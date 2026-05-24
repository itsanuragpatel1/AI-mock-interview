import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import useInterviewStore from '../store/interviewStore';

const API = 'http://localhost:3001/api';

// Animated score circle
function ScoreCircle({ score, size = 160 }) {
  const [display, setDisplay] = useState(0);
  const radius = (size - 20) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (display / 100) * circumference;
  const color = score >= 75 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
  const label = score >= 80 ? 'Excellent' : score >= 65 ? 'Good' : score >= 50 ? 'Fair' : 'Needs Work';

  useEffect(() => {
    const timer = setInterval(() => {
      setDisplay(prev => {
        if (prev >= score) { clearInterval(timer); return score; }
        return prev + 1;
      });
    }, 20);
    return () => clearInterval(timer);
  }, [score]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={12} />
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none" stroke={color} strokeWidth={12}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.05s linear' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display font-black text-4xl text-white">{display}</span>
          <span className="text-xs text-white/40">/ 100</span>
        </div>
      </div>
      <span className="font-semibold text-sm" style={{ color }}>{label}</span>
    </div>
  );
}

// Score bar
function ScoreBar({ label, value, delay = 0 }) {
  const [width, setWidth] = useState(0);
  const color = value >= 75 ? '#10b981' : value >= 50 ? '#6c5ce7' : '#f59e0b';

  useEffect(() => {
    const timer = setTimeout(() => setWidth(value), delay + 200);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-white/70">{label}</span>
        <span className="font-semibold text-white">{value}%</span>
      </div>
      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-1000 ease-out"
          style={{ width: `${width}%`, background: `linear-gradient(90deg, ${color}88, ${color})` }}
        />
      </div>
    </div>
  );
}

// Question breakdown accordion
function QuestionCard({ item, index }) {
  const [open, setOpen] = useState(index === 0);
  const scoreColor = item.score >= 7 ? '#10b981' : item.score >= 4 ? '#f59e0b' : '#ef4444';

  return (
    <div className="glass-card overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-start justify-between gap-4 p-5 text-left hover:bg-white/[0.03] transition-colors"
      >
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div
            className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center text-xs font-bold text-white"
            style={{ background: `${scoreColor}33`, border: `1px solid ${scoreColor}55` }}
          >
            {index + 1}
          </div>
          <p className="text-white/80 text-sm leading-relaxed line-clamp-2">{item.question}</p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <span className="font-bold text-sm" style={{ color: scoreColor }}>{item.score || 0}/10</span>
          <span className="text-white/30 text-lg transition-transform duration-200" style={{ transform: open ? 'rotate(180deg)' : 'none' }}>⌄</span>
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 space-y-4 border-t border-white/5 pt-4">
              {/* User's answer */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-white/25 mb-2">Your Answer</div>
                <div className="text-sm text-white/60 leading-relaxed bg-white/[0.03] rounded-lg p-3">
                  {item.skipped ? <em className="text-white/30">Skipped</em> : (item.userAnswer || <em className="text-white/30">No answer recorded</em>)}
                </div>
              </div>

              {/* AI Feedback */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-white/25 mb-2">AI Evaluation</div>
                <div className="text-sm text-white/70 leading-relaxed">{item.feedback}</div>
              </div>

              {/* Ideal answer */}
              <div className="p-3 rounded-lg bg-blue-900/20 border border-blue-700/30">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-400/70 mb-1">💡 Strong Answer Would Cover</div>
                <div className="text-sm text-blue-200/80 leading-relaxed">{item.idealAnswer}</div>
              </div>

              {/* Tip */}
              <div className="p-3 rounded-lg bg-amber-900/20 border border-amber-700/30">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-400/70 mb-1">🚀 Improvement Tip</div>
                <div className="text-sm text-amber-200/80 leading-relaxed">{item.improvementTip}</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ReportPage() {
  const navigate = useNavigate();
  const { report, mode, difficulty, duration, resetAll } = useInterviewStore();
  const [downloading, setDownloading] = useState(false);

  // Redirect if no report
  useEffect(() => {
    if (!report) navigate('/');
  }, [report, navigate]);

  if (!report) return null;

  const { overallScore, breakdown, evaluatedAnswers, meta } = report;

  const categoryScores = [
    ['Technical Knowledge', breakdown?.technicalKnowledge || 0],
    ['Communication Clarity', breakdown?.communicationClarity || 0],
    ['Problem Solving', breakdown?.problemSolving || 0],
    ['Confidence & Tone', breakdown?.confidenceTone || 0],
    ['Answer Depth', breakdown?.answerDepth || 0],
  ];

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      const res = await axios.post(`${API}/report/pdf`, { report }, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `mockint-report-${Date.now()}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleNewInterview = () => {
    resetAll();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-surface-950">
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-64 bg-brand-800/10 blur-3xl" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-5 max-w-5xl mx-auto border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-brand flex items-center justify-center text-sm">🎙️</div>
          <span className="font-display font-bold text-white">MockInt</span>
        </div>
        <span className="text-sm text-brand-400 font-medium">Interview Report</span>
        <div className="flex gap-3">
          <button
            id="download-pdf-btn"
            onClick={handleDownloadPDF}
            disabled={downloading}
            className="btn-secondary text-sm flex items-center gap-2"
          >
            {downloading ? (
              <><div className="w-3 h-3 border border-white/40 border-t-transparent rounded-full animate-spin" /> Generating...</>
            ) : (
              <>📥 Download PDF</>
            )}
          </button>
          <button id="new-interview-btn" onClick={handleNewInterview} className="btn-primary text-sm">
            New Interview
          </button>
        </div>
      </nav>

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-10 space-y-8">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-display font-black text-4xl text-white mb-1">Your Results</h1>
          <p className="text-white/40 text-sm">
            {meta?.mode?.replace('_', ' + ')} · {meta?.difficulty} · {meta?.duration} min ·
            {meta?.answeredQuestions}/{meta?.totalQuestions} questions answered
          </p>
        </motion.div>

        {/* Score + Breakdown */}
        <motion.div
          className="glass-card p-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="flex flex-col lg:flex-row items-center lg:items-start gap-10">
            {/* Score Circle */}
            <div className="flex flex-col items-center gap-4">
              <ScoreCircle score={overallScore} />
              <div className="text-center">
                <p className="text-xs text-white/30 uppercase tracking-wider">Overall Score</p>
              </div>
            </div>

            {/* Bars */}
            <div className="flex-1 w-full space-y-4">
              <h3 className="font-semibold text-white mb-4">Performance Breakdown</h3>
              {categoryScores.map(([label, val], i) => (
                <ScoreBar key={label} label={label} value={val} delay={i * 150} />
              ))}
            </div>
          </div>

          {/* Summary */}
          {breakdown?.overallSummary && (
            <div className="mt-6 pt-6 border-t border-white/5">
              <p className="text-white/60 text-sm leading-relaxed">{breakdown.overallSummary}</p>
            </div>
          )}
        </motion.div>

        {/* Strengths + Improvements */}
        {(breakdown?.topStrengths?.length > 0 || breakdown?.areasToImprove?.length > 0) && (
          <motion.div
            className="grid sm:grid-cols-2 gap-5"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="p-5 rounded-2xl bg-emerald-900/15 border border-emerald-700/25">
              <h3 className="font-semibold text-emerald-400 mb-3 text-sm">✅ Top Strengths</h3>
              <ul className="space-y-2">
                {(breakdown.topStrengths || []).map((s, i) => (
                  <li key={i} className="text-sm text-emerald-200/70 flex items-start gap-2">
                    <span className="text-emerald-500 mt-0.5">•</span> {s}
                  </li>
                ))}
              </ul>
            </div>
            <div className="p-5 rounded-2xl bg-amber-900/15 border border-amber-700/25">
              <h3 className="font-semibold text-amber-400 mb-3 text-sm">📈 Areas to Improve</h3>
              <ul className="space-y-2">
                {(breakdown.areasToImprove || []).map((s, i) => (
                  <li key={i} className="text-sm text-amber-200/70 flex items-start gap-2">
                    <span className="text-amber-500 mt-0.5">•</span> {s}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}

        {/* Per-question breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="font-display font-bold text-2xl text-white mb-4">Question Breakdown</h2>
          <div className="space-y-3">
            {(evaluatedAnswers || []).map((item, i) => (
              <QuestionCard key={i} item={item} index={i} />
            ))}
          </div>
        </motion.div>

        {/* Bottom CTA */}
        <motion.div
          className="text-center py-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <p className="text-white/30 text-sm mb-4">Ready to improve? Practice again with a new session.</p>
          <button onClick={handleNewInterview} className="btn-primary px-10 py-3">
            🚀 Start New Interview
          </button>
        </motion.div>
      </div>
    </div>
  );
}
