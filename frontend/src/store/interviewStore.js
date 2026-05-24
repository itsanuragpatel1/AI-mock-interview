import { create } from 'zustand';

const useInterviewStore = create((set, get) => ({
  // Mode & Config
  mode: null,           // 'resume' | 'topic' | 'jd' | 'resume_jd'
  resumeData: null,     // parsed resume object
  jobDescription: '',
  selectedTopics: [],
  duration: 30,
  difficulty: 'mid',

  // Session
  sessionId: null,
  totalQuestions: 0,
  currentQuestionIndex: 0,
  currentQuestion: null,

  // Interview State
  interviewState: 'idle', // idle | intro | ai_speaking | listening | processing | finished

  // Transcript & Answers
  currentTranscript: '',
  finalTranscript: '',
  conversationLog: [], // [{ role: 'ai'|'user', text, timestamp }]

  // Subtitles
  showSubtitles: true,

  // Microphone
  isMuted: false,
  micPermission: null, // null | 'granted' | 'denied'

  // Report
  report: null,

  // Timer
  timeLeft: 0, // seconds

  // Actions
  setMode: (mode) => set({ mode }),
  setResumeData: (resumeData) => set({ resumeData }),
  setJobDescription: (jd) => set({ jobDescription: jd }),
  setSelectedTopics: (topics) => set({ selectedTopics: topics }),
  setDuration: (duration) => set({ duration, timeLeft: duration * 60 }),
  setDifficulty: (difficulty) => set({ difficulty }),
  setMicPermission: (perm) => set({ micPermission: perm }),

  setSession: ({ sessionId, totalQuestions, currentQuestion }) =>
    set({ sessionId, totalQuestions, currentQuestion, currentQuestionIndex: 0 }),

  setCurrentQuestion: (question) => set({ currentQuestion: question }),
  setInterviewState: (state) => set({ interviewState: state }),
  setCurrentTranscript: (text) => set({ currentTranscript: text }),
  setFinalTranscript: (text) => set({ finalTranscript: text }),
  setIsMuted: (muted) => set({ isMuted: muted }),
  setShowSubtitles: (show) => set({ showSubtitles: show }),
  setReport: (report) => set({ report }),
  setTimeLeft: (t) => set({ timeLeft: t }),

  nextQuestion: (questionData) => {
    const state = get();
    set({
      currentQuestionIndex: state.currentQuestionIndex + 1,
      currentQuestion: questionData,
      currentTranscript: '',
      finalTranscript: '',
    });
  },

  addToLog: (entry) => set((state) => ({
    conversationLog: [...state.conversationLog, { ...entry, timestamp: Date.now() }],
  })),

  resetInterview: () => set({
    sessionId: null,
    totalQuestions: 0,
    currentQuestionIndex: 0,
    currentQuestion: null,
    interviewState: 'idle',
    currentTranscript: '',
    finalTranscript: '',
    conversationLog: [],
    report: null,
    timeLeft: 0,
  }),

  resetAll: () => set({
    mode: null,
    resumeData: null,
    jobDescription: '',
    selectedTopics: [],
    duration: 30,
    difficulty: 'mid',
    sessionId: null,
    totalQuestions: 0,
    currentQuestionIndex: 0,
    currentQuestion: null,
    interviewState: 'idle',
    currentTranscript: '',
    finalTranscript: '',
    conversationLog: [],
    showSubtitles: true,
    isMuted: false,
    micPermission: null,
    report: null,
    timeLeft: 0,
  }),
}));

export default useInterviewStore;
