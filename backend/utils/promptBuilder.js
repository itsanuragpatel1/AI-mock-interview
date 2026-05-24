/**
 * Build the system prompt for the LLM based on interview mode and context
 */
function buildPrompt({ mode, resumeData, jobDescription, topics, difficulty, totalQuestions }) {
  const difficultyGuide = {
    beginner: 'Focus on fundamentals, basic concepts, and simple problem-solving. Avoid overly complex questions.',
    mid: 'Mix of conceptual and practical questions. Include some design and architecture questions.',
    senior: 'Focus on system design, architecture decisions, trade-offs, leadership, and complex problem solving.',
  };

  const basePersonality = `You are Alex, a professional technical interviewer at a top tech company. 
You are warm, encouraging, and professional. You conduct realistic interviews that help candidates grow.
Start with a welcoming tone and build rapport before diving into technical questions.
${difficultyGuide[difficulty] || difficultyGuide.mid}`;

  switch (mode) {
    case 'resume':
      return buildResumePrompt(basePersonality, resumeData, difficulty);

    case 'topic':
      return buildTopicPrompt(basePersonality, topics, difficulty);

    case 'jd':
      return buildJDPrompt(basePersonality, jobDescription, difficulty);

    case 'resume_jd':
      return buildResumeJDPrompt(basePersonality, resumeData, jobDescription, difficulty);

    default:
      return buildTopicPrompt(basePersonality, topics || ['General Software Engineering'], difficulty);
  }
}

function buildResumePrompt(base, resumeData, difficulty) {
  if (!resumeData) return base;

  const skills = resumeData.skills?.slice(0, 15).join(', ') || 'Not specified';
  const experience = resumeData.experience?.map(e =>
    `${e.role} at ${e.company} (${e.duration})`
  ).slice(0, 3).join('; ') || 'Not specified';
  const projects = resumeData.projects?.map(p =>
    `${p.name}: ${p.description} using ${p.technologies?.join(', ')}`
  ).slice(0, 3).join('; ') || 'Not specified';

  return `${base}

CANDIDATE PROFILE:
- Name: ${resumeData.name || 'Candidate'}
- Years of Experience: ${resumeData.totalYearsExperience || 'Unknown'}
- Key Skills: ${skills}
- Recent Experience: ${experience}
- Notable Projects: ${projects}
- Education: ${resumeData.education?.[0] ? `${resumeData.education[0].degree} in ${resumeData.education[0].field}` : 'Not specified'}

INTERVIEW FOCUS:
- Ask questions directly related to their listed skills and experience
- Reference specific projects and technologies they've used
- Ask them to elaborate on their actual work experiences
- Probe deeper on any claimed expertise
- Make the interview feel personalized to THEIR background`;
}

function buildTopicPrompt(base, topics, difficulty) {
  const topicList = Array.isArray(topics) ? topics.join(', ') : (topics || 'General Software Engineering');

  return `${base}

INTERVIEW TOPICS: ${topicList}

INTERVIEW FOCUS:
- Cover all listed topics proportionally
- Start with foundational concepts before advancing to complex topics
- Include both theoretical understanding and practical application questions
- For combination tech stacks (e.g., MERN), ask about how the technologies work together
- Include at least one scenario-based or problem-solving question per major topic`;
}

function buildJDPrompt(base, jobDescription, difficulty) {
  if (!jobDescription) return base;

  return `${base}

JOB DESCRIPTION CONTEXT:
${jobDescription.substring(0, 2000)}

INTERVIEW FOCUS:
- Interview the candidate AS IF you are from this specific company
- Focus on skills and requirements mentioned in the JD
- Ask culture-fit and role-specific questions based on the job
- Probe for experience with the specific technologies listed
- Include questions about team collaboration and workflow matching this company's style
- Make the candidate feel like this is a REAL interview for this exact role`;
}

function buildResumeJDPrompt(base, resumeData, jobDescription, difficulty) {
  const resumePart = resumeData ? `
CANDIDATE BACKGROUND:
- Skills: ${resumeData.skills?.slice(0, 15).join(', ') || 'Unknown'}
- Experience: ${resumeData.totalYearsExperience || '?'} years
- Latest Role: ${resumeData.experience?.[0]?.role || 'Unknown'} at ${resumeData.experience?.[0]?.company || 'Unknown'}
- Key Projects: ${resumeData.projects?.slice(0, 2).map(p => p.name).join(', ') || 'None listed'}` : '';

  return `${base}
${resumePart}

JOB DESCRIPTION:
${(jobDescription || '').substring(0, 1500)}

INTERVIEW FOCUS:
- This is a highly personalized interview combining the candidate's actual background with the specific role
- Compare their experience directly to the job requirements
- Identify gaps between their background and the role — ask about those areas
- Ask about their most relevant projects that align with this position
- Include both technical depth questions AND fit-for-role questions
- Make this feel like the final-round, most important interview of their career for this role`;
}

module.exports = { buildPrompt };
