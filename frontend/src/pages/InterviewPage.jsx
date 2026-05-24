import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import useInterviewStore from '../store/interviewStore';
import { useInterview } from '../hooks/useInterview';
import { useSilenceDetector } from '../hooks/useSilenceDetector';

// AI Avatar — animated waveform when speaking
function AIAvatar({ state }) {
  const bars = [4, 7, 12, 18, 24, 18, 12, 7, 4];
  const isSpeaking = state === 'ai_speaking';
  const isListening = state === 'listening';
  const isProcessing = state === 'processing';

  return (
    <div className="relative flex flex-col items-center">
      {/* Outer glow ring */}
      <div className={`absolute inset-0 rounded-full transition-all duration-700 ${
        isSpeaking ? 'bg-brand-600/20 blur-2xl scale-125 animate-pulse-slow' :
        isListening ? 'bg-emerald-600/15 blur-2xl scale-110' :
        'bg-transparent'
      }`} />

      {/* Avatar circle */}
      <div className={`relative w-36 h-36 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${
        isSpeaking ? 'border-brand-500/70 bg-brand-900/40 glow-brand' :
        isListening ? 'border-emerald-500/50 bg-emerald-900/20' :
        isProcessing ? 'border-yellow-500/40 bg-yellow-900/10' :
        'border-white/[0.15] bg-white/5'
      }`}>
        {/* Waveform (speaking) */}
        {isSpeaking && (
          <div className="flex items-center gap-1 h-16">
            {bars.map((h, i) => (
              <div
                key={i}
                className="wave-bar w-1.5 rounded-full"
                style={{
                  height: `${h}px`,
                  animationDelay: `${i * 0.07}s`,
                  animationDuration: `${0.8 + (i % 3) * 0.2}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* Mic icon (listening) */}
        {isListening && (
          <div className="relative">
            <div className="text-4xl">🎙️</div>
            <div className="absolute -inset-3 border border-emerald-500/30 rounded-full animate-ping opacity-60" />
          </div>
        )}

        {/* Thinking spinner */}
        {isProcessing && (
          <div className="flex flex-col items-center gap-2">
            <div className="text-3xl">🤔</div>
            <div className="w-6 h-0.5 bg-yellow-500/50 rounded animate-pulse" />
          </div>
        )}

        {/* Idle */}
        {state === 'idle' && <div className="text-5xl">🤖</div>}
        {state === 'finished' && <div className="text-5xl">🎉</div>}
      </div>

      {/* AI name */}
      <div className="mt-4 text-center">
        <p className="font-semibold text-white text-sm">Alex</p>
        <p className="text-xs text-white/40">AI Interviewer</p>
      </div>
    </div>
  );
}

// Status badge
function StatusBadge({ state }) {
  const configs = {
    ai_speaking: { label: 'Speaking', className: 'status-speaking', dot: 'bg-brand-400' },
    listening: { label: 'Listening', className: 'status-listening', dot: 'bg-accent-green animate-pulse' },
    processing: { label: 'Thinking...', className: 'status-thinking', dot: 'bg-accent-yellow animate-pulse' },
    idle: { label: 'Initializing', className: 'status-idle', dot: 'bg-white/30' },
    finished: { label: 'Complete', className: 'status-idle', dot: 'bg-emerald-400' },
  };

  const config = configs[state] || configs.idle;

  return (
    <div className={config.className}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </div>
  );
}

// Transcript overlay
function TranscriptOverlay({ log, currentTranscript, interviewState }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [log, currentTranscript]);

  return (
    <div
      ref={scrollRef}
      className="h-full overflow-y-auto no-scrollbar p-4 space-y-3"
    >
      {log.map((entry, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex gap-2 ${entry.role === 'ai' ? '' : 'flex-row-reverse'}`}
        >
          <div className={`text-xs px-3 py-2 rounded-xl max-w-[85%] leading-relaxed ${
            entry.role === 'ai'
              ? 'bg-brand-900/50 text-brand-200 border border-brand-800/50 rounded-tl-sm'
              : 'bg-white/[0.08] text-white/80 border border-white/10 rounded-tr-sm'
          }`}>
            <span className={`block text-[10px] font-bold mb-1 ${entry.role === 'ai' ? 'text-brand-400' : 'text-white/30'}`}>
              {entry.role === 'ai' ? 'ALEX' : 'YOU'}
            </span>
            {entry.text}
          </div>
        </motion.div>
      ))}

      {/* Live interim transcript */}
      {currentTranscript && interviewState === 'listening' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-row-reverse gap-2"
        >
          <div className="text-xs px-3 py-2 rounded-xl max-w-[85%] bg-white/5 text-white/50 border border-white/10 italic leading-relaxed">
            <span className="block text-[10px] font-bold mb-1 text-white/20">YOU (live)</span>
            {currentTranscript}
            <span className="inline-block w-1.5 h-3 bg-white/40 ml-1 animate-pulse rounded-sm" />
          </div>
        </motion.div>
      )}
    </div>
  );
}

// Timer component
function Timer({ timeLeft, duration }) {
  const pct = duration > 0 ? (timeLeft / (duration * 60)) * 100 : 100;
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const isLow = timeLeft < 5 * 60;

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-sm font-mono font-semibold transition-colors ${
      isLow ? 'border-red-500/40 bg-red-900/20 text-red-400' : 'border-white/10 bg-white/5 text-white/70'
    }`}>
      <span className={`text-xs ${isLow ? 'animate-pulse' : ''}`}>⏱</span>
      {mins}:{secs.toString().padStart(2, '0')}
    </div>
  );
}

export default function InterviewPage() {
  const navigate = useNavigate();
  const store = useInterviewStore();
  const {
    startInterview,
    skipQuestion,
    endInterview,
    handleSilenceDetected,
    isSTTReady,
    isAIPlaying,
  } = useInterview();

  const [micStream, setMicStream] = useState(null);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const timerRef = useRef(null);
  const startedRef = useRef(false);

  // Start interview on mount
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    startInterview();
  }, []);

  // Timer countdown
  useEffect(() => {
    if (store.interviewState === 'idle' || store.interviewState === 'finished') return;
    if (store.timeLeft <= 0) return;

    timerRef.current = setInterval(() => {
      store.setTimeLeft(Math.max(0, store.timeLeft - 1));
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [store.interviewState, store.timeLeft]);

  // Navigate to report when finished
  useEffect(() => {
    if (store.interviewState === 'finished' && store.report) {
      setTimeout(() => navigate('/report'), 1500);
    }
  }, [store.interviewState, store.report, navigate]);

  // Get mic stream for silence detector
  useEffect(() => {
    if (store.interviewState === 'listening') {
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(setMicStream)
        .catch(() => {});
    }
    return () => {
      if (micStream) micStream.getTracks().forEach(t => t.stop());
    };
  }, [store.interviewState]);

  useSilenceDetector({
    stream: micStream,
    isActive: store.interviewState === 'listening',
    onSilence: handleSilenceDetected,
  });

  const handleMuteToggle = () => store.setIsMuted(!store.isMuted);
  const progress = store.totalQuestions > 0
    ? ((store.currentQuestionIndex) / store.totalQuestions) * 100
    : 0;

  return (
    <div className="h-screen bg-surface-950 flex flex-col overflow-hidden">
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-b from-surface-900 to-surface-950" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-brand-900/10 rounded-full blur-3xl" />
      </div>

      {/* Top Bar */}
      <div className="relative z-20 flex items-center justify-between px-6 py-4 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-gradient-brand flex items-center justify-center text-sm">🎙️</div>
          <span className="font-display font-bold text-white text-sm">MockInt</span>
          <span className="text-white/20 text-sm">|</span>
          <StatusBadge state={store.interviewState} />
        </div>

        <div className="flex items-center gap-3">
          {/* Question progress */}
          <div className="hidden sm:flex items-center gap-2 text-xs text-white/40">
            <div className="w-24 h-1 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-brand rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span>{store.currentQuestionIndex}/{store.totalQuestions}</span>
          </div>

          <Timer timeLeft={store.timeLeft} duration={store.duration} />

          {/* Subtitles toggle */}
          <button
            id="subtitles-toggle"
            onClick={() => store.setShowSubtitles(!store.showSubtitles)}
            className={`btn-ghost text-xs px-3 py-1.5 ${store.showSubtitles ? 'text-brand-400' : 'text-white/30'}`}
            title="Toggle subtitles"
          >
            CC
          </button>

          {/* End interview */}
          <button
            id="end-interview-btn"
            onClick={() => setShowEndConfirm(true)}
            className="btn-ghost text-xs px-3 py-1.5 text-red-400/70 hover:text-red-400"
          >
            End
          </button>
        </div>
      </div>

      {/* Main Area */}
      <div className="relative z-10 flex-1 flex overflow-hidden">

        {/* Center: AI + current question */}
        <div className="flex-1 flex flex-col items-center justify-center gap-8 p-8">

          {/* AI Avatar */}
          <motion.div
            key={store.interviewState}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <AIAvatar state={store.interviewState} />
          </motion.div>

          {/* Current Question */}
          <AnimatePresence mode="wait">
            {store.currentQuestion && (
              <motion.div
                key={store.currentQuestion}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-2xl text-center"
              >
                <div className="text-xs font-bold uppercase tracking-widest text-white/25 mb-3">
                  Question {store.currentQuestionIndex + 1} of {store.totalQuestions}
                </div>
                <p className="text-white text-xl font-medium leading-relaxed">
                  {store.currentQuestion}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Listening indicator */}
          <AnimatePresence>
            {store.interviewState === 'listening' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-3"
              >
                <div className="flex items-center gap-1.5">
                  {[...Array(5)].map((_, i) => (
                    <div
                      key={i}
                      className={`rounded-full bg-accent-green transition-all duration-150 ${
                        store.isMuted ? 'w-1.5 h-1.5 opacity-30' : 'w-1.5 animate-wave'
                      }`}
                      style={{
                        height: store.isMuted ? '6px' : undefined,
                        animationDelay: `${i * 0.1}s`,
                        animationDuration: `${0.6 + i * 0.1}s`,
                      }}
                    />
                  ))}
                </div>
                <p className="text-xs text-white/40">
                  {store.isMuted ? '🔇 Muted — unmute to speak' : 'Listening... speak your answer'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right panel: Transcript */}
        <AnimatePresence>
          {store.showSubtitles && (
            <motion.div
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 300, opacity: 0 }}
              transition={{ type: 'spring', damping: 25 }}
              className="w-80 border-l border-white/5 bg-surface-900/50 backdrop-blur-sm flex flex-col"
            >
              <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-white/30">Live Transcript</span>
                <button
                  onClick={() => store.setShowSubtitles(false)}
                  className="text-white/20 hover:text-white/50 text-lg leading-none"
                >×</button>
              </div>
              <div className="flex-1 overflow-hidden">
                <TranscriptOverlay
                  log={store.conversationLog}
                  currentTranscript={store.currentTranscript}
                  interviewState={store.interviewState}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Controls */}
      <div className="relative z-20 flex items-center justify-center gap-4 px-6 py-5 border-t border-white/5 bg-surface-900/30 backdrop-blur-md">
        {/* Mute toggle */}
        <motion.button
          id="mute-btn"
          onClick={handleMuteToggle}
          whileTap={{ scale: 0.93 }}
          className={`w-14 h-14 rounded-full border-2 flex items-center justify-center text-xl transition-all duration-200 ${
            store.isMuted
              ? 'bg-red-600/20 border-red-500/50 text-red-400'
              : 'bg-white/8 border-white/20 text-white hover:border-white/35'
          }`}
          title={store.isMuted ? 'Unmute' : 'Mute'}
        >
          {store.isMuted ? '🔇' : '🎙️'}
        </motion.button>

        {/* Skip question */}
        <button
          id="skip-btn"
          onClick={skipQuestion}
          disabled={store.interviewState === 'ai_speaking' || store.interviewState === 'processing'}
          className="btn-ghost text-sm disabled:opacity-30"
        >
          Skip Question →
        </button>
      </div>

      {/* End Interview Confirmation Modal */}
      <AnimatePresence>
        {showEndConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass-card p-8 max-w-sm w-full text-center"
            >
              <div className="text-4xl mb-4">🏁</div>
              <h3 className="font-display font-bold text-xl text-white mb-2">End Interview?</h3>
              <p className="text-white/50 text-sm mb-6">
                You've answered {store.currentQuestionIndex} of {store.totalQuestions} questions. 
                Your report will be generated from answers so far.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setShowEndConfirm(false)} className="flex-1 btn-secondary">
                  Continue
                </button>
                <button
                  onClick={() => { setShowEndConfirm(false); endInterview(); }}
                  className="flex-1 btn-danger"
                >
                  End & Get Report
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Finishing overlay */}
      <AnimatePresence>
        {store.interviewState === 'finished' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              className="text-center"
            >
              <div className="text-7xl mb-6 animate-bounce">🎉</div>
              <h2 className="font-display font-bold text-3xl text-white mb-2">Interview Complete!</h2>
              <p className="text-white/50">Preparing your report...</p>
              <div className="mt-6 w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
