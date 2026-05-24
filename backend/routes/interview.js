const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { generateQuestions, generateFollowUp, evaluateAnswer, generateReport } = require('../services/groq');
const { buildPrompt } = require('../utils/promptBuilder');

const router = express.Router();

// In-memory session store (no DB for now)
const sessions = new Map();

// POST /api/interview/start
router.post('/start', async (req, res) => {
  try {
    const {
      mode,           // 'resume' | 'topic' | 'jd' | 'resume_jd'
      resumeData,     // parsed resume object
      jobDescription, // JD text
      topics,         // array of topic strings
      duration,       // 15 | 30 | 45 | 60
      difficulty,     // 'beginner' | 'mid' | 'senior'
    } = req.body;

    // Calculate question count based on duration
    const questionCounts = { 15: 5, 30: 10, 45: 15, 60: 20 };
    const totalQuestions = questionCounts[duration] || 10;

    const sessionId = uuidv4();
    const prompt = buildPrompt({ mode, resumeData, jobDescription, topics, difficulty, totalQuestions });

    // Generate initial questions
    const questions = await generateQuestions(prompt, totalQuestions, difficulty);

    const session = {
      sessionId,
      mode,
      difficulty,
      duration,
      totalQuestions,
      questions,
      currentIndex: 0,
      answers: [],
      startTime: Date.now(),
    };

    sessions.set(sessionId, session);

    res.json({
      success: true,
      sessionId,
      totalQuestions,
      // Return first question (intro/icebreaker)
      currentQuestion: questions[0],
      questionNumber: 1,
    });
  } catch (err) {
    console.error('[Interview Start Error]', err);
    res.status(500).json({ error: err.message || 'Failed to start interview' });
  }
});

// POST /api/interview/next
router.post('/next', async (req, res) => {
  try {
    const { sessionId, answer, skipped } = req.body;

    const session = sessions.get(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    // Store answer for current question
    const currentQ = session.questions[session.currentIndex];
    session.answers.push({
      question: currentQ,
      answer: answer || '',
      skipped: skipped || false,
      timestamp: Date.now(),
    });

    session.currentIndex++;

    // Check if interview is complete
    if (session.currentIndex >= session.totalQuestions) {
      sessions.set(sessionId, session);
      return res.json({
        success: true,
        finished: true,
        sessionId,
      });
    }

    // Get next question — optionally generate a follow-up based on previous answer
    let nextQuestion = session.questions[session.currentIndex];

    // If answer was substantial and not skipped, sometimes generate a follow-up
    if (!skipped && answer && answer.length > 50 && Math.random() < 0.35) {
      try {
        const followUp = await generateFollowUp(currentQ, answer, session.difficulty);
        if (followUp) {
          nextQuestion = followUp;
          // Replace in questions array
          session.questions[session.currentIndex] = followUp;
        }
      } catch (e) {
        // Fall back to pre-generated question
      }
    }

    sessions.set(sessionId, session);

    res.json({
      success: true,
      finished: false,
      currentQuestion: nextQuestion,
      questionNumber: session.currentIndex + 1,
      totalQuestions: session.totalQuestions,
    });
  } catch (err) {
    console.error('[Interview Next Error]', err);
    res.status(500).json({ error: err.message || 'Failed to get next question' });
  }
});

// POST /api/interview/finish
router.post('/finish', async (req, res) => {
  try {
    const { sessionId } = req.body;

    const session = sessions.get(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    // Generate comprehensive report
    const report = await generateReport(session);

    // Store report in session
    session.report = report;
    sessions.set(sessionId, session);

    res.json({
      success: true,
      report,
    });
  } catch (err) {
    console.error('[Interview Finish Error]', err);
    res.status(500).json({ error: err.message || 'Failed to generate report' });
  }
});

// GET /api/interview/session/:sessionId
router.get('/session/:sessionId', (req, res) => {
  const session = sessions.get(req.params.sessionId);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  res.json({ success: true, session });
});

module.exports = router;
