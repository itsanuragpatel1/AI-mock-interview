import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState } from 'react';
import useInterviewStore from '../store/interviewStore';

const INTERVIEW_MODES = [
  {
    id: 'resume',
    icon: '📄',
    title: 'Resume Interview',
    description: 'Upload your resume and get tailored questions based on your actual experience and projects.',
    gradient: 'from-violet-600/20 to-purple-600/20',
    border: 'border-violet-500/30',
    tag: 'Most Personalized',
  },
  {
    id: 'topic',
    icon: '🎯',
    title: 'Topic / Technology',
    description: 'Pick from popular topics or build your own custom tech stack combo for a focused interview.',
    gradient: 'from-blue-600/20 to-cyan-600/20',
    border: 'border-blue-500/30',
    tag: 'Topic-Focused',
  },
  {
    id: 'jd',
    icon: '💼',
    title: 'Job Description',
    description: 'Paste a JD and get interviewed exactly as that company would — role requirements and culture fit.',
    gradient: 'from-emerald-600/20 to-teal-600/20',
    border: 'border-emerald-500/30',
    tag: 'Company-Specific',
  },
  {
    id: 'resume_jd',
    icon: '⚡',
    title: 'Resume + JD Combined',
    description: 'Maximum personalisation — upload resume AND paste JD for the most realistic interview experience.',
    gradient: 'from-orange-600/20 to-rose-600/20',
    border: 'border-orange-500/30',
    tag: 'Most Realistic',
    featured: true,
  },
];

const TOPIC_CATEGORIES = [
  {
    label: 'Frontend',
    topics: ['React', 'Vue.js', 'Angular', 'Next.js', 'TypeScript', 'HTML/CSS'],
  },
  {
    label: 'Backend',
    topics: ['Node.js', 'Express', 'Python', 'Django', 'FastAPI', 'Java Spring'],
  },
  {
    label: 'Full Stack Combos',
    topics: ['MERN Stack', 'MEAN Stack', 'MEVN Stack', 'T3 Stack', 'Django + React'],
  },
  {
    label: 'CS Fundamentals',
    topics: ['DSA', 'System Design', 'Database Design', 'OOP', 'OS Concepts'],
  },
  {
    label: 'DevOps & Cloud',
    topics: ['AWS', 'Docker', 'Kubernetes', 'CI/CD', 'GCP', 'Azure'],
  },
  {
    label: 'Databases',
    topics: ['SQL', 'MongoDB', 'PostgreSQL', 'Redis', 'GraphQL'],
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const stagger = {
  show: { transition: { staggerChildren: 0.1 } },
};

export default function HomePage() {
  const navigate = useNavigate();
  const { setMode, setSelectedTopics } = useInterviewStore();
  const [hoveredMode, setHoveredMode] = useState(null);

  const handleModeSelect = (modeId) => {
    setMode(modeId);
    if (modeId === 'topic') {
      // Don't navigate yet — let them pick topics below
      document.getElementById('topic-picker')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/setup');
    }
  };

  const handleTopicStart = (topic) => {
    setMode('topic');
    setSelectedTopics([topic]);
    navigate('/setup');
  };

  return (
    <div className="min-h-screen bg-surface-950 overflow-x-hidden">
      {/* Background effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand-700/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-purple-700/8 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-0 w-64 h-64 bg-blue-700/6 rounded-full blur-3xl" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-5 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-brand flex items-center justify-center text-lg">🎙️</div>
          <span className="font-display font-bold text-xl text-white">MockInt</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-white/40 hidden sm:block">AI-Powered Interview Practice</span>
          <div className="w-2 h-2 rounded-full bg-accent-green animate-pulse" />
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 text-center px-6 pt-16 pb-20 max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-900/40 border border-brand-700/40 text-brand-300 text-sm font-medium mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse" />
            Real-time AI Interviewer — Voice First
          </div>
          <h1 className="font-display font-black text-5xl sm:text-6xl lg:text-7xl text-white mb-6 leading-none">
            Ace Your Next
            <br />
            <span className="text-gradient">Technical Interview</span>
          </h1>
          <p className="text-lg text-white/50 max-w-2xl mx-auto leading-relaxed">
            Practice with a real AI interviewer that listens, responds, and evaluates you — just like the real thing. Voice-first, low-latency, brutally honest.
          </p>
        </motion.div>

        {/* Stats */}
        <motion.div
          className="flex items-center justify-center gap-8 mt-10 flex-wrap"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.5 }}
        >
          {[['4', 'Interview Modes'], ['< 1s', 'Response Latency'], ['100', 'Point Scoring'], ['∞', 'Practice Sessions']].map(([val, label]) => (
            <div key={label} className="text-center">
              <div className="font-display font-bold text-2xl text-brand-400">{val}</div>
              <div className="text-xs text-white/40 mt-0.5">{label}</div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Mode Cards */}
      <section className="relative z-10 px-6 pb-20 max-w-7xl mx-auto">
        <motion.div
          className="text-center mb-10"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
        >
          <h2 className="font-display font-bold text-3xl text-white mb-2">Choose Your Interview Mode</h2>
          <p className="text-white/40">Select how you want to practice today</p>
        </motion.div>

        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 gap-5"
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
        >
          {INTERVIEW_MODES.map((mode) => (
            <motion.div
              key={mode.id}
              variants={fadeUp}
              onHoverStart={() => setHoveredMode(mode.id)}
              onHoverEnd={() => setHoveredMode(null)}
              onClick={() => handleModeSelect(mode.id)}
              className={`relative cursor-pointer rounded-2xl border p-7 transition-all duration-300 bg-gradient-to-br ${mode.gradient} ${mode.border} hover:scale-[1.02] hover:shadow-2xl hover:shadow-brand-900/30`}
            >
              {mode.featured && (
                <div className="absolute -top-3 right-6 px-3 py-1 bg-gradient-brand rounded-full text-xs font-bold text-white shadow-lg">
                  ⭐ Best
                </div>
              )}
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-2xl flex-shrink-0">
                  {mode.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-display font-bold text-xl text-white">{mode.title}</h3>
                    <span className="tag text-[11px] px-2 py-0.5">{mode.tag}</span>
                  </div>
                  <p className="text-white/55 text-sm leading-relaxed">{mode.description}</p>
                </div>
                <motion.div
                  animate={{ x: hoveredMode === mode.id ? 4 : 0 }}
                  className="text-white/30 mt-1"
                >
                  →
                </motion.div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Topic Grid */}
      <section id="topic-picker" className="relative z-10 px-6 pb-24 max-w-7xl mx-auto">
        <motion.div
          className="text-center mb-10"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
        >
          <h2 className="font-display font-bold text-3xl text-white mb-2">Quick Topic Start</h2>
          <p className="text-white/40">Click any topic to jump straight into a focused interview</p>
        </motion.div>

        <div className="space-y-8">
          {TOPIC_CATEGORIES.map((cat, ci) => (
            <motion.div
              key={cat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: ci * 0.08 }}
            >
              <h3 className="text-xs font-bold uppercase tracking-widest text-white/30 mb-3 pl-1">{cat.label}</h3>
              <div className="flex flex-wrap gap-3">
                {cat.topics.map((topic) => (
                  <motion.button
                    key={topic}
                    id={`topic-${topic.replace(/[^a-z0-9]/gi, '-').toLowerCase()}`}
                    onClick={() => handleTopicStart(topic)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.97 }}
                    className="px-5 py-2.5 rounded-xl glass-card text-white/70 text-sm font-medium
                               hover:text-white hover:border-brand-500/50 hover:bg-brand-900/20
                               transition-all duration-200"
                  >
                    {topic}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Multi-select CTA */}
        <motion.div
          className="mt-12 text-center p-8 rounded-2xl border border-dashed border-white/10 bg-white/[0.02]"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
        >
          <p className="text-white/40 text-sm mb-4">Want to combine multiple topics?</p>
          <button
            id="custom-topic-btn"
            onClick={() => { setMode('topic'); navigate('/setup'); }}
            className="btn-secondary text-sm"
          >
            🔧 Build Custom Tech Stack Interview →
          </button>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 text-center py-8 text-white/20 text-xs border-t border-white/5">
        MockInt — AI Interview Practice • No sign-up required • Built with Groq + Deepgram
      </footer>
    </div>
  );
}
