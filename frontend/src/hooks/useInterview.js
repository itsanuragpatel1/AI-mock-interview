import { useCallback, useRef, useEffect } from 'react';
import axios from 'axios';
import useInterviewStore from '../store/interviewStore';
import { useAudioPlayer } from './useAudioPlayer';
import { useDeepgramSTT } from './useDeepgramSTT';

const API = 'http://localhost:3001/api';

const ACKNOWLEDGEMENTS = [
  "Great, thank you for sharing that.",
  "I see, that's very interesting.",
  "Good point. Let me follow up on that.",
  "Thank you for that answer.",
  "Alright, moving on to the next one.",
  "That's a solid response.",
  "I appreciate the detail there.",
];

function getAck() {
  return ACKNOWLEDGEMENTS[Math.floor(Math.random() * ACKNOWLEDGEMENTS.length)];
}

export function useInterview() {
  const store = useInterviewStore();
  const { speak, stop: stopAudio, isPlaying } = useAudioPlayer();

  // ── Refs (never stale in callbacks) ─────────────────────────────────────────
  const accumulatedRef = useRef('');
  const isProcessingRef = useRef(false);
  const silenceCountRef = useRef(0);

  // Mirror store values into refs so callbacks never capture stale state
  const interviewStateRef = useRef('idle');
  const sessionIdRef = useRef(null);
  const storeRef = useRef(store);

  useEffect(() => { interviewStateRef.current = store.interviewState; }, [store.interviewState]);
  useEffect(() => { sessionIdRef.current = store.sessionId; }, [store.sessionId]);
  useEffect(() => { storeRef.current = store; });

  // ── Helper: set state in both store and ref atomically ───────────────────────
  const setState = useCallback((s) => {
    interviewStateRef.current = s;
    storeRef.current.setInterviewState(s);
  }, []);

  // ── speakText ────────────────────────────────────────────────────────────────
  // Stored in ref so submitAnswer can call the latest version without circular deps
  const speakTextRef = useRef(null);

  const speakText = useCallback(async (text, onDone) => {
    setState('ai_speaking');
    storeRef.current.addToLog({ role: 'ai', text });

    await speak(text, {
      onEnd: () => {
        // Reset accumulator every time AI finishes speaking → user starts fresh
        accumulatedRef.current = '';
        storeRef.current.setCurrentTranscript('');
        silenceCountRef.current = 0;
        setState('listening');
        onDone?.();
      },
      onError: () => {
        accumulatedRef.current = '';
        storeRef.current.setCurrentTranscript('');
        setState('listening');
        onDone?.();
      },
    });
  }, [speak, setState]);

  speakTextRef.current = speakText; // always latest

  // ── submitAnswer ─────────────────────────────────────────────────────────────
  const submitAnswerRef = useRef(null);

  const finishInterview = useCallback(async () => {
    setState('processing');
    await speakTextRef.current(
      "That wraps up our interview. You did a great job! Give me just a moment to compile your detailed performance report.",
      async () => {
        try {
          const res = await axios.post(`${API}/interview/finish`, { sessionId: sessionIdRef.current });
          storeRef.current.setReport(res.data.report);
          setState('finished');
        } catch (err) {
          console.error('[Finish Error]', err);
          setState('finished');
        }
      }
    );
  }, [setState]);

  const submitAnswer = useCallback(async (answer) => {
    try {
      setState('processing');

      const res = await axios.post(`${API}/interview/next`, {
        sessionId: sessionIdRef.current,
        answer: answer || '',
        skipped: !answer || answer === '[SKIPPED]',
      });

      const { finished, currentQuestion } = res.data;

      if (finished) {
        await finishInterview();
        return;
      }

      storeRef.current.nextQuestion(currentQuestion);

      // AI acknowledges the previous answer then asks the next question
      const fullText = `${getAck()} ${currentQuestion}`;
      await speakTextRef.current(fullText);
    } catch (err) {
      console.error('[Submit Answer Error]', err);
      setState('listening');
    } finally {
      isProcessingRef.current = false;
    }
  }, [setState, finishInterview]);

  submitAnswerRef.current = submitAnswer; // always latest

  // ── STT Callbacks (all use refs, never stale) ────────────────────────────────

  const handleFinalTranscript = useCallback((text) => {
    if (!text.trim()) return;
    accumulatedRef.current = (accumulatedRef.current + ' ' + text).trim();
    storeRef.current.setCurrentTranscript(accumulatedRef.current);
  }, []);

  const handleInterimTranscript = useCallback((text) => {
    const full = (accumulatedRef.current + ' ' + text).trim();
    storeRef.current.setCurrentTranscript(full);
  }, []);

  const handleSpeechStart = useCallback(() => {
    // User started speaking — if AI is mid-sentence, cut it off immediately
    if (interviewStateRef.current === 'ai_speaking') {
      stopAudio();
      accumulatedRef.current = '';
      storeRef.current.setCurrentTranscript('');
      setState('listening');
    }
    silenceCountRef.current = 0;
  }, [stopAudio, setState]);

  const handleUtteranceEnd = useCallback(async () => {
    // ── Core fix: use interviewStateRef, NOT store.interviewState ──────────────
    if (isProcessingRef.current) return;
    if (interviewStateRef.current !== 'listening') return;

    const answer = accumulatedRef.current.trim();
    if (!answer) return;

    console.log('[Interview] Utterance ended, answer:', answer);

    isProcessingRef.current = true;
    storeRef.current.setFinalTranscript(answer);
    storeRef.current.addToLog({ role: 'user', text: answer });
    accumulatedRef.current = '';
    storeRef.current.setCurrentTranscript('');

    await submitAnswerRef.current(answer);
  }, []); // No deps — reads everything from refs

  // ── useDeepgramSTT hook ──────────────────────────────────────────────────────
  const { connect, disconnect, isReady } = useDeepgramSTT({
    onFinalTranscript: handleFinalTranscript,
    onInterimTranscript: handleInterimTranscript,
    onSpeechStart: handleSpeechStart,
    onUtteranceEnd: handleUtteranceEnd,
  });

  // ── startInterview ───────────────────────────────────────────────────────────
  const startInterview = useCallback(async () => {
    setState('processing');
    isProcessingRef.current = false;
    accumulatedRef.current = '';

    try {
      const s = storeRef.current;
      const res = await axios.post(`${API}/interview/start`, {
        mode: s.mode,
        resumeData: s.resumeData,
        jobDescription: s.jobDescription,
        topics: s.selectedTopics,
        duration: s.duration,
        difficulty: s.difficulty,
      });

      const { sessionId, totalQuestions, currentQuestion } = res.data;
      s.setSession({ sessionId, totalQuestions, currentQuestion });
      sessionIdRef.current = sessionId;

      // Start microphone
      await connect();

      const greeting = `Hello! Welcome to your MockInt interview. I'm Alex, your interviewer today. We have ${s.duration} minutes together, so let's make the most of it. To get started — ${currentQuestion}`;

      await speakTextRef.current(greeting);
    } catch (err) {
      console.error('[Start Interview Error]', err);
      setState('idle');
    }
  }, [connect, setState]);

  // ── handleSilenceDetected ────────────────────────────────────────────────────
  const handleSilenceDetected = useCallback(async () => {
    if (interviewStateRef.current !== 'listening') return;
    if (isProcessingRef.current) return;

    silenceCountRef.current++;

    const prompts = [
      "Take your time, there's no rush at all.",
      "Feel free to think out loud if that helps.",
      "Whenever you're ready, go ahead.",
    ];

    if (silenceCountRef.current <= 2) {
      const prompt = prompts[(silenceCountRef.current - 1) % prompts.length];
      await speakTextRef.current(prompt);
    } else {
      // Too many silences — move on
      silenceCountRef.current = 0;
      isProcessingRef.current = true;
      storeRef.current.addToLog({ role: 'user', text: '[No response — skipped]' });
      await submitAnswerRef.current('');
    }
  }, []);

  // ── skipQuestion ─────────────────────────────────────────────────────────────
  const skipQuestion = useCallback(async () => {
    if (isProcessingRef.current) return;
    isProcessingRef.current = true;
    stopAudio();
    accumulatedRef.current = '';
    storeRef.current.setCurrentTranscript('');
    storeRef.current.addToLog({ role: 'user', text: '[Skipped]' });
    await submitAnswerRef.current('[SKIPPED]');
  }, [stopAudio]);

  // ── endInterview ─────────────────────────────────────────────────────────────
  const endInterview = useCallback(async () => {
    isProcessingRef.current = false;
    stopAudio();
    disconnect();
    await finishInterview();
  }, [stopAudio, disconnect, finishInterview]);

  // Cleanup on unmount
  useEffect(() => () => { stopAudio(); disconnect(); }, [stopAudio, disconnect]);

  return {
    startInterview,
    skipQuestion,
    endInterview,
    handleSilenceDetected,
    isSTTReady: isReady,
    isAIPlaying: isPlaying,
  };
}
