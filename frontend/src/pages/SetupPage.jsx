import { useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import axios from 'axios';
import useInterviewStore from '../store/interviewStore';

const API = 'http://localhost:3001/api';

const ALL_TOPICS = [
  'React', 'Vue.js', 'Angular', 'Next.js', 'TypeScript', 'HTML/CSS',
  'Node.js', 'Express', 'Python', 'Django', 'FastAPI', 'Java Spring',
  'MERN Stack', 'MEAN Stack', 'MEVN Stack', 'T3 Stack',
  'DSA', 'System Design', 'Database Design', 'OOP', 'OS Concepts',
  'AWS', 'Docker', 'Kubernetes', 'CI/CD', 'GCP',
  'SQL', 'MongoDB', 'PostgreSQL', 'Redis', 'GraphQL',
];

const DURATIONS = [15, 30, 45, 60];
const DIFFICULTIES = [
  { id: 'beginner', label: 'Beginner', desc: 'Fundamentals & basics', color: 'text-emerald-400 border-emerald-500/40 bg-emerald-900/20' },
  { id: 'mid', label: 'Mid-level', desc: '1–3 years experience', color: 'text-blue-400 border-blue-500/40 bg-blue-900/20' },
  { id: 'senior', label: 'Senior', desc: 'Architecture & leadership', color: 'text-orange-400 border-orange-500/40 bg-orange-900/20' },
];

export default function SetupPage() {
  const navigate = useNavigate();
  const store = useInterviewStore();

  const [uploadState, setUploadState] = useState('idle'); // idle | uploading | done | error
  const [uploadError, setUploadError] = useState('');
  const [micState, setMicState] = useState('unchecked'); // unchecked | checking | granted | denied
  const [isStarting, setIsStarting] = useState(false);
  const [selectedTopics, setSelectedTopics] = useState(store.selectedTopics || []);

  const showResume = ['resume', 'resume_jd'].includes(store.mode);
  const showJD = ['jd', 'resume_jd'].includes(store.mode);
  const showTopics = store.mode === 'topic';

  // Resume upload
  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setUploadState('uploading');
    setUploadError('');

    const formData = new FormData();
    formData.append('resume', file);

    try {
      const res = await axios.post(`${API}/resume/parse`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      store.setResumeData(res.data.data);
      setUploadState('done');
    } catch (err) {
      setUploadError(err.response?.data?.error || 'Failed to parse resume');
      setUploadState('error');
    }
  }, [store]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/msword': ['.doc'],
    },
    maxFiles: 1,
  });

  // Mic check
  const checkMic = async () => {
    setMicState('checking');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(t => t.stop());
      setMicState('granted');
      store.setMicPermission('granted');
    } catch {
      setMicState('denied');
      store.setMicPermission('denied');
    }
  };

  const toggleTopic = (topic) => {
    setSelectedTopics(prev =>
      prev.includes(topic) ? prev.filter(t => t !== topic) : [...prev, topic]
    );
  };

  const canStart = () => {
    if (micState !== 'granted') return false;
    if (showResume && !store.resumeData && store.mode !== 'jd') return false;
    if (showTopics && selectedTopics.length === 0) return false;
    return true;
  };

  const handleStart = async () => {
    if (!canStart()) return;
    store.setSelectedTopics(selectedTopics);
    store.resetInterview();
    navigate('/interview');
  };

  return (
    <div className="min-h-screen bg-surface-950">
      {/* Bg effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-800/8 rounded-full blur-3xl" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-5 max-w-4xl mx-auto border-b border-white/5">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-white/60 hover:text-white transition-colors text-sm">
          ← Back
        </button>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-brand flex items-center justify-center text-sm">🎙️</div>
          <span className="font-display font-bold text-white">MockInt</span>
        </div>
        <div className="text-xs text-white/30 capitalize">{store.mode?.replace('_', ' + ')} mode</div>
      </nav>

      <div className="relative z-10 max-w-4xl mx-auto px-6 py-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-display font-bold text-4xl text-white mb-2">Interview Setup</h1>
          <p className="text-white/40 mb-10">Configure your session before we begin.</p>
        </motion.div>

        <div className="space-y-8">

          {/* Resume Upload */}
          {showResume && (
            <motion.div className="glass-card p-6" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <h2 className="font-semibold text-white mb-1 flex items-center gap-2">📄 Upload Resume <span className="text-xs text-white/30 font-normal">(PDF or DOCX)</span></h2>
              <p className="text-sm text-white/40 mb-4">We'll parse your resume and tailor questions to your experience.</p>

              <div
                {...getRootProps()}
                id="resume-dropzone"
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200
                  ${isDragActive ? 'border-brand-500 bg-brand-900/20' : 'border-white/10 hover:border-white/25 hover:bg-white/[0.03]'}
                  ${uploadState === 'done' ? 'border-emerald-500/50 bg-emerald-900/10' : ''}
                  ${uploadState === 'error' ? 'border-red-500/50 bg-red-900/10' : ''}`}
              >
                <input {...getInputProps()} />
                {uploadState === 'idle' && (
                  <div>
                    <div className="text-3xl mb-3">{isDragActive ? '📂' : '📎'}</div>
                    <p className="text-white/60 text-sm">{isDragActive ? 'Drop it here!' : 'Drag & drop your resume, or click to browse'}</p>
                    <p className="text-white/25 text-xs mt-2">PDF, DOC, DOCX up to 10MB</p>
                  </div>
                )}
                {uploadState === 'uploading' && (
                  <div>
                    <div className="text-3xl mb-3 animate-bounce">⏳</div>
                    <p className="text-white/60 text-sm">Parsing resume with AI...</p>
                  </div>
                )}
                {uploadState === 'done' && (
                  <div>
                    <div className="text-3xl mb-3">✅</div>
                    <p className="text-emerald-400 text-sm font-medium">Resume parsed successfully!</p>
                    {store.resumeData?.name && <p className="text-white/40 text-xs mt-1">{store.resumeData.name} • {store.resumeData.skills?.length || 0} skills detected</p>}
                    <p className="text-white/25 text-xs mt-2">Click to replace</p>
                  </div>
                )}
                {uploadState === 'error' && (
                  <div>
                    <div className="text-3xl mb-3">❌</div>
                    <p className="text-red-400 text-sm">{uploadError}</p>
                    <p className="text-white/30 text-xs mt-2">Click to try again</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Job Description */}
          {showJD && (
            <motion.div className="glass-card p-6" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
              <h2 className="font-semibold text-white mb-1 flex items-center gap-2">💼 Job Description</h2>
              <p className="text-sm text-white/40 mb-4">Paste the full JD and we'll interview you as that company would.</p>
              <textarea
                id="jd-textarea"
                className="textarea-field h-40 text-sm"
                placeholder="Paste the job description here... (role requirements, tech stack, company info)"
                value={store.jobDescription}
                onChange={e => store.setJobDescription(e.target.value)}
              />
              {store.jobDescription.length > 0 && (
                <p className="text-xs text-white/30 mt-2">{store.jobDescription.length} characters</p>
              )}
            </motion.div>
          )}

          {/* Topic Selector */}
          {showTopics && (
            <motion.div className="glass-card p-6" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <h2 className="font-semibold text-white mb-1">🎯 Select Topics</h2>
              <p className="text-sm text-white/40 mb-4">Choose one or more technologies for your interview. {selectedTopics.length > 0 && <span className="text-brand-400">{selectedTopics.length} selected</span>}</p>
              <div className="flex flex-wrap gap-2">
                {ALL_TOPICS.map(topic => (
                  <button
                    key={topic}
                    onClick={() => toggleTopic(topic)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 border
                      ${selectedTopics.includes(topic)
                        ? 'bg-brand-600/30 border-brand-500 text-brand-200'
                        : 'bg-white/[0.03] border-white/10 text-white/50 hover:border-white/20 hover:text-white/80'}`}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Duration */}
          <motion.div className="glass-card p-6" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <h2 className="font-semibold text-white mb-1">⏱️ Interview Duration</h2>
            <p className="text-sm text-white/40 mb-4">AI paces question count accordingly.</p>
            <div className="grid grid-cols-4 gap-3">
              {DURATIONS.map(d => (
                <button
                  key={d}
                  id={`duration-${d}`}
                  onClick={() => store.setDuration(d)}
                  className={`py-3 rounded-xl text-sm font-semibold border transition-all duration-150
                    ${store.duration === d
                      ? 'bg-brand-600/30 border-brand-500 text-brand-200'
                      : 'bg-white/[0.03] border-white/10 text-white/50 hover:border-white/20 hover:text-white'}`}
                >
                  {d} min
                </button>
              ))}
            </div>
          </motion.div>

          {/* Difficulty */}
          <motion.div className="glass-card p-6" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <h2 className="font-semibold text-white mb-1">🎚️ Difficulty Level</h2>
            <p className="text-sm text-white/40 mb-4">Sets the depth and complexity of questions.</p>
            <div className="grid grid-cols-3 gap-4">
              {DIFFICULTIES.map(d => (
                <button
                  key={d.id}
                  id={`difficulty-${d.id}`}
                  onClick={() => store.setDifficulty(d.id)}
                  className={`py-4 px-3 rounded-xl border text-center transition-all duration-150
                    ${store.difficulty === d.id ? d.color : 'bg-white/[0.03] border-white/10 text-white/50 hover:border-white/20'}`}
                >
                  <div className="font-semibold text-sm">{d.label}</div>
                  <div className="text-xs mt-0.5 opacity-70">{d.desc}</div>
                </button>
              ))}
            </div>
          </motion.div>

          {/* Mic Check */}
          <motion.div className="glass-card p-6" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <h2 className="font-semibold text-white mb-1">🎤 Microphone Check</h2>
            <p className="text-sm text-white/40 mb-4">Required for voice-based interview. We need mic access.</p>
            <div className="flex items-center gap-4">
              {micState === 'unchecked' && (
                <button id="mic-check-btn" onClick={checkMic} className="btn-secondary text-sm">
                  Test Microphone
                </button>
              )}
              {micState === 'checking' && (
                <div className="flex items-center gap-2 text-white/60 text-sm">
                  <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
                  Requesting access...
                </div>
              )}
              {micState === 'granted' && (
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-900/20 border border-emerald-500/30 text-emerald-400 text-sm font-medium">
                    <span>✅</span> Microphone ready
                  </div>
                  <button onClick={checkMic} className="btn-ghost text-xs">Re-test</button>
                </div>
              )}
              {micState === 'denied' && (
                <div className="flex items-center gap-3">
                  <div className="px-4 py-2 rounded-lg bg-red-900/20 border border-red-500/30 text-red-400 text-sm">
                    ❌ Mic access denied — please allow in browser settings
                  </div>
                  <button onClick={checkMic} className="btn-ghost text-xs">Try Again</button>
                </div>
              )}
            </div>
          </motion.div>

          {/* Start Button */}
          <motion.div
            className="pt-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <button
              id="start-interview-btn"
              onClick={handleStart}
              disabled={!canStart() || isStarting}
              className="w-full btn-primary py-4 text-lg font-display font-bold disabled:opacity-40"
            >
              {isStarting ? (
                <span className="flex items-center justify-center gap-3">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Starting Interview...
                </span>
              ) : (
                <span>🚀 Start Interview</span>
              )}
            </button>

            {!canStart() && (
              <p className="text-center text-xs text-white/30 mt-3">
                {micState !== 'granted' ? '⚠️ Microphone access required to start' :
                 showTopics && selectedTopics.length === 0 ? '⚠️ Select at least one topic' :
                 showResume && !store.resumeData ? '⚠️ Upload your resume to continue' :
                 ''}
              </p>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
