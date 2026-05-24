const Groq = require('groq-sdk');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const MODEL = 'llama-3.3-70b-versatile';

/**
 * Extract structured data from raw resume text
 */
async function extractResumeStructure(rawText) {
  const prompt = `You are a resume parser. Extract structured information from the following resume text.
Return ONLY a valid JSON object with these fields:
{
  "name": "candidate name",
  "email": "email if present",
  "phone": "phone if present",
  "summary": "professional summary or objective",
  "skills": ["skill1", "skill2", ...],
  "experience": [
    {
      "company": "company name",
      "role": "job title",
      "duration": "time period",
      "highlights": ["key achievement or responsibility"]
    }
  ],
  "education": [
    {
      "institution": "school name",
      "degree": "degree type",
      "field": "field of study",
      "year": "graduation year"
    }
  ],
  "projects": [
    {
      "name": "project name",
      "description": "what it does",
      "technologies": ["tech1", "tech2"]
    }
  ],
  "totalYearsExperience": 0
}

Resume text:
${rawText.substring(0, 4000)}`;

  const response = await groq.chat.completions.create({
    model: MODEL,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.1,
    max_tokens: 1500,
    response_format: { type: 'json_object' },
  });

  try {
    return JSON.parse(response.choices[0].message.content);
  } catch {
    return { rawText, skills: [], experience: [], projects: [] };
  }
}

/**
 * Generate interview questions based on context
 */
async function generateQuestions(systemPrompt, totalQuestions, difficulty) {
  const userPrompt = `Generate exactly ${totalQuestions} interview questions.
The first 1-2 questions should be warm-up/icebreaker questions (introduce yourself, tell me about your background).
The remaining questions should progressively get more technical based on the ${difficulty} difficulty level.
Return ONLY a valid JSON array of strings: ["question1", "question2", ...]
No numbering, no extra text, just the JSON array.`;

  const response = await groq.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.7,
    max_tokens: 2000,
    response_format: { type: 'json_object' },
  });

  try {
    const content = response.choices[0].message.content;
    // Handle both array and object with questions key
    const parsed = JSON.parse(content);
    if (Array.isArray(parsed)) return parsed;
    if (parsed.questions) return parsed.questions;
    // Try to find any array in the object
    const firstArray = Object.values(parsed).find(v => Array.isArray(v));
    return firstArray || generateFallbackQuestions(totalQuestions);
  } catch {
    return generateFallbackQuestions(totalQuestions);
  }
}

/**
 * Generate a contextual follow-up question based on the candidate's answer
 */
async function generateFollowUp(question, answer, difficulty) {
  const prompt = `You are a technical interviewer. The candidate answered the following question.
Question: "${question}"
Candidate's Answer: "${answer}"

Generate ONE natural follow-up question that digs deeper into their answer or clarifies something interesting they mentioned.
The follow-up should feel conversational and relevant to what they said.
Difficulty level: ${difficulty}
Return ONLY the question text, nothing else.`;

  const response = await groq.chat.completions.create({
    model: MODEL,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 150,
  });

  return response.choices[0].message.content.trim();
}

/**
 * Evaluate a single answer
 */
async function evaluateAnswer(question, answer, difficulty) {
  const prompt = `You are an expert technical interviewer evaluating a candidate's answer.
Question: "${question}"
Candidate's Answer: "${answer || 'No answer provided'}"
Difficulty: ${difficulty}

Evaluate and return a JSON object:
{
  "score": 0-10,
  "feedback": "brief evaluation of their answer",
  "idealAnswer": "what a strong answer should cover (2-3 key points)",
  "improvementTip": "one specific tip to improve"
}`;

  const response = await groq.chat.completions.create({
    model: MODEL,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    max_tokens: 500,
    response_format: { type: 'json_object' },
  });

  try {
    return JSON.parse(response.choices[0].message.content);
  } catch {
    return { score: 5, feedback: 'Unable to evaluate', idealAnswer: '', improvementTip: '' };
  }
}

/**
 * Generate comprehensive post-interview report
 */
async function generateReport(session) {
  const { answers, difficulty, mode, duration } = session;

  if (!answers || answers.length === 0) {
    return generateEmptyReport();
  }

  // Evaluate each answer
  const evaluatedAnswers = await Promise.all(
    answers.map(async (item) => {
      const evaluation = await evaluateAnswer(item.question, item.answer, difficulty);
      return {
        question: item.question,
        userAnswer: item.answer || '',
        skipped: item.skipped,
        ...evaluation,
      };
    })
  );

  // Calculate scores
  const scores = evaluatedAnswers.map(a => a.score || 0);
  const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;

  // Generate category breakdown via LLM
  const breakdownPrompt = `Based on this interview performance summary, provide category scores.
Interview mode: ${mode}, Difficulty: ${difficulty}
Questions answered: ${answers.length}
Average answer score: ${avgScore.toFixed(1)}/10
Sample answers: ${JSON.stringify(evaluatedAnswers.slice(0, 3).map(a => ({ q: a.question, score: a.score })))}

Return JSON:
{
  "technicalKnowledge": 0-100,
  "communicationClarity": 0-100,
  "problemSolving": 0-100,
  "confidenceTone": 0-100,
  "answerDepth": 0-100,
  "overallSummary": "2-3 sentence overall assessment",
  "topStrengths": ["strength1", "strength2"],
  "areasToImprove": ["area1", "area2"]
}`;

  let breakdown = {};
  try {
    const bResponse = await groq.chat.completions.create({
      model: MODEL,
      messages: [{ role: 'user', content: breakdownPrompt }],
      temperature: 0.3,
      max_tokens: 600,
      response_format: { type: 'json_object' },
    });
    breakdown = JSON.parse(bResponse.choices[0].message.content);
  } catch {
    breakdown = {
      technicalKnowledge: Math.round(avgScore * 10),
      communicationClarity: Math.round(avgScore * 10),
      problemSolving: Math.round(avgScore * 10),
      confidenceTone: Math.round(avgScore * 10),
      answerDepth: Math.round(avgScore * 10),
      overallSummary: 'Interview completed.',
      topStrengths: [],
      areasToImprove: [],
    };
  }

  const overallScore = Math.round(
    (breakdown.technicalKnowledge +
      breakdown.communicationClarity +
      breakdown.problemSolving +
      breakdown.confidenceTone +
      breakdown.answerDepth) / 5
  );

  return {
    overallScore,
    breakdown,
    evaluatedAnswers,
    meta: {
      mode,
      difficulty,
      duration,
      totalQuestions: session.totalQuestions,
      answeredQuestions: answers.length,
      completedAt: new Date().toISOString(),
    },
  };
}

function generateFallbackQuestions(count) {
  const fallback = [
    "Tell me about yourself and your background.",
    "What motivated you to pursue this field?",
    "Describe a challenging project you've worked on.",
    "How do you approach problem-solving?",
    "What are your strongest technical skills?",
    "Tell me about a time you had to learn something quickly.",
    "How do you handle tight deadlines?",
    "What's your experience with version control?",
    "Describe your ideal work environment.",
    "Where do you see yourself in 5 years?",
    "What's a recent technology trend you're excited about?",
    "How do you ensure code quality in your projects?",
    "Describe your experience working in a team.",
    "What's the most complex system you've designed?",
    "How do you stay updated with new technologies?",
  ];
  return fallback.slice(0, count);
}

function generateEmptyReport() {
  return {
    overallScore: 0,
    breakdown: {
      technicalKnowledge: 0,
      communicationClarity: 0,
      problemSolving: 0,
      confidenceTone: 0,
      answerDepth: 0,
      overallSummary: 'No answers were recorded.',
      topStrengths: [],
      areasToImprove: [],
    },
    evaluatedAnswers: [],
    meta: { completedAt: new Date().toISOString() },
  };
}

module.exports = {
  extractResumeStructure,
  generateQuestions,
  generateFollowUp,
  evaluateAnswer,
  generateReport,
};
