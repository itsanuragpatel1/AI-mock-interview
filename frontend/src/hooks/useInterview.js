import { useCallback, useRef, useEffect } from 'react';
import axios from 'axios';
import useInterviewStore from '../store/interviewStore';
import { useAudioPlayer } from './useAudioPlayer';
import { useDeepgramSTT } from './useDeepgramSTT';

const API = 'http://localhost:3001/api';

// Filler acknowledgements AI uses between answers
const ACKNOWLEDGEMENTS = [
  "Great, thank you for sharing that.",
  "I see, that's interesting.",
  "Good point. Let me ask you about this next.",
  "Thank you for that answer.",
  "Alright, moving on.",
  "That's a solid response.",
  "I appreciate the detail there.",
];

function getAck() {
  return ACKNOWLEDGEMENTS[Math.floor(Math.random() * ACKNOWLEDGEMENTS.length)];
}

export function useInterview() {
  const store = useInterviewStore();
  const { speak, stop: stopAudio, isPlaying } = useAudioPlayer();
  const accumulatedTranscript = useRef('');
  const isSpeechActiveRef = useRef(false);
  const isProcessingRef = useRef(false);
  const silencePromptCountRef = useRef(0);

  const handleFinalTranscript = useCallback((text) => {
    if (text.trim()) {
      accumulatedTranscript.current += ' ' + text;
      store.setCurrentTranscript(accumulatedTranscript.current.trim());
    }
  }, [store]);

  const handleInterimTranscript = useCallback((text) => {
    const full = (accumulatedTranscript.current + ' ' + text).trim();
    store.setCurrentTranscript(full);
  }, [store]);

  const handleSpeechStart = useCallback(() => {
    if (store.interviewState === 'ai_speaking') {
      stopAudio();
      store.setInterviewState('listening');
    }
    isSpeechActiveRef.current = true;
    silencePromptCountRef.current = 0;
  }, [store, stopAudio]);

  const handleUtteranceEnd = useCallback(async () => {
    if (isProcessingRef.current) return;
    if (store.interviewState !== 'listening') return;

    const answer = accumulatedTranscript.current.trim();
    if (!answer) return;

    isProcessingRef.current = true;
    isSpeechActiveRef.current = false;
    store.setInterviewState('processing');
    store.setFinalTranscript(answer);
    store.addToLog({ role: 'user', text: answer });
    accumulatedTranscript.current = '';

    await submitAnswer(answer);
    isProcessingRef.current = false;
  }, [store]);

  const { connect, disconnect, isReady } = useDeepgramSTT({
    onFinalTranscript: handleFinalTranscript,
    onInterimTranscript: handleInterimTranscript,
    onSpeechStart: handleSpeechStart,
    onUtteranceEnd: handleUtteranceEnd,
  });

  const startListening = useCallback(() => {
    store.setInterviewState('listening');
    accumulatedTranscript.current = '';
    store.setCurrentTranscript('');
    silencePromptCountRef.current = 0;
  }, [store]);

  const speakText = useCallback(async (text, onDone) => {
    store.setInterviewState('ai_speaking');
    store.addToLog({ role: 'ai', text });

    await speak(text, {
      onEnd: () => {
        store.setInterviewState('listening');
        onDone?.();
      },
      onError: () => {
        store.setInterviewState('listening');
        onDone?.();
      },
    });
  }, [speak, store]);

  const submitAnswer = useCallback(async (answer) => {
    try {
      const res = await axios.post(`${API}/interview/next`, {
        sessionId: store.sessionId,
        answer,
      });

      const { finished, currentQuestion, questionNumber } = res.data;

      if (finished) {
        await finishInterview();
        return;
      }

      store.nextQuestion(currentQuestion);

      // AI acknowledges then asks next question
      const ack = getAck();
      const fullText = `${ack} ${currentQuestion}`;
      await speakText(fullText);
    } catch (err) {
      console.error('[Submit Answer Error]', err);
      store.setInterviewState('listening');
    }
  }, [store, speakText]);

  const finishInterview = useCallback(async () => {
    store.setInterviewState('processing');

    await speakText(
      "That wraps up our interview. You did great. Just a moment while I put together your detailed performance report.",
      async () => {
        try {
          const res = await axios.post(`${API}/interview/finish`, {
            sessionId: store.sessionId,
          });
          store.setReport(res.data.report);
          store.setInterviewState('finished');
        } catch (err) {
          console.error('[Finish Error]', err);
          store.setInterviewState('finished');
        }
      }
    );
  }, [store, speakText]);

  const startInterview = useCallback(async () => {
    store.setInterviewState('processing');

    try {
      const res = await axios.post(`${API}/interview/start`, {
        mode: store.mode,
        resumeData: store.resumeData,
        jobDescription: store.jobDescription,
        topics: store.selectedTopics,
        duration: store.duration,
        difficulty: store.difficulty,
      });

      const { sessionId, totalQuestions, currentQuestion } = res.data;
      store.setSession({ sessionId, totalQuestions, currentQuestion });

      // Connect microphone STT
      await connect();

      // Start with AI greeting
      const greeting = `Hello! Welcome to your MockInt interview. I'm Alex, your interviewer today. 
We have ${store.duration} minutes together, so let's make the most of it. 
Feel free to take your time with each answer. Let's begin — ${currentQuestion}`;

      store.addToLog({ role: 'ai', text: greeting });
      store.setInterviewState('ai_speaking');

      await speak(greeting, {
        onEnd: () => store.setInterviewState('listening'),
        onError: () => store.setInterviewState('listening'),
      });
    } catch (err) {
      console.error('[Start Interview Error]', err);
      store.setInterviewState('idle');
    }
  }, [store, connect, speak]);

  const handleSilenceDetected = useCallback(async () => {
    if (store.interviewState !== 'listening') return;
    if (isProcessingRef.current) return;

    silencePromptCountRef.current++;

    const prompts = [
      "Take your time, there's no rush.",
      "Feel free to think out loud.",
      "Whenever you're ready, go ahead.",
      "No worries, take a moment to gather your thoughts.",
    ];

    if (silencePromptCountRef.current <= 2) {
      const prompt = prompts[(silencePromptCountRef.current - 1) % prompts.length];
      await speakText(prompt);
    } else {
      // Move to next question after too many silences
      silencePromptCountRef.current = 0;
      await submitAnswer('');
    }
  }, [store, speakText, submitAnswer]);

  const skipQuestion = useCallback(async () => {
    if (isProcessingRef.current) return;
    isProcessingRef.current = true;
    stopAudio();
    accumulatedTranscript.current = '';
    store.setCurrentTranscript('');
    store.setInterviewState('processing');
    await submitAnswer('[SKIPPED]');
    isProcessingRef.current = false;
  }, [stopAudio, store, submitAnswer]);

  const endInterview = useCallback(async () => {
    stopAudio();
    disconnect();
    await finishInterview();
  }, [stopAudio, disconnect, finishInterview]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAudio();
      disconnect();
    };
  }, [stopAudio, disconnect]);

  return {
    startInterview,
    skipQuestion,
    endInterview,
    handleSilenceDetected,
    isSTTReady: isReady,
    isAIPlaying: isPlaying,
    startListening,
  };
}
