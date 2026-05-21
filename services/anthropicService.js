const Anthropic = require('@anthropic-ai/sdk');

/**
 * Parses raw resume text using Anthropic Claude into a structured JSON candidate profile.
 * 
 * @param {string} resumeText - The raw text extracted from candidate's resume PDF.
 * @returns {Promise<Object>} The parsed candidate profile.
 */
exports.parseResumeText = async (resumeText) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('Anthropic API key not configured.');
  }

  const client = new Anthropic({
    apiKey: apiKey
  });

  const prompt = `You are a professional recruiting assistant and an expert AI Resume Parser. 
You are given the raw extracted text from a candidate's resume PDF.
Your job is to analyze the text and extract all professional details exactly matching the requested JSON schema.

Extracted Resume Text:
-----------------------------------------
${resumeText}
-----------------------------------------

JSON Schema to return:
{
  "fullName": "Full Name",
  "email": "Email Address",
  "phone": "Phone Number",
  "location": "City, State, Country",
  "summary": "Short 2-3 sentence professional summary",
  "skills": ["List of all skills, tools, and methodologies mentioned"],
  "primarySkills": ["Top 3 to 5 core technical/engineering skills based on deepest professional experience, projects, or mention"],
  "additionalSkills": ["All other tools, libraries, secondary technologies, and soft skills mentioned"],
  "totalExperience": "Years of experience as a string or number (e.g. '3')",
  "isFresher": true/false (set to true only if they have no professional experience listed),
  "education": [
    {
      "degree": "Degree (e.g. Bachelor of Science in Computer Science)",
      "institution": "University or School Name",
      "startYear": "Start Year",
      "endYear": "End Year or 'Present'",
      "percentage": "GPA or percentage if found, otherwise blank"
    }
  ],
  "experience": [
    {
      "companyName": "Company Name",
      "designation": "Job Title",
      "startDate": "Start Date",
      "endDate": "End Date or 'Present'",
      "responsibilities": "Brief summary of responsibilities and achievements"
    }
  ],
  "currentCTC": "Current CTC if mentioned (otherwise left blank)",
  "expectedCTC": "Expected CTC if mentioned (otherwise left blank)",
  "github": "Github profile link if found (otherwise left blank)",
  "linkedin": "Linkedin URL if found (otherwise left blank)",
  "portfolio": "Personal portfolio URL if found (otherwise left blank)"
}

Only return a valid, parseable JSON block, and absolutely nothing else. Do not wrap in markdown code blocks.`;

  console.log('🤖 [AI Service] Invoking Anthropic Claude messages API...');
  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    messages: [{ role: "user", content: prompt }],
  });

  const reply = message.content[0].text.trim();
  console.log('🤖 [AI Service] Claude reply received.');

  // Clean markdown blocks if Claude wraps it
  let cleanJson = reply;
  if (cleanJson.startsWith('```')) {
    cleanJson = cleanJson.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
  }

  return JSON.parse(cleanJson);
};

/**
 * Generates the first welcome message and open-ended technical question.
 */
exports.generateStartInterviewQuestion = async ({ candidateName, skillsList, experienceText, summary, targetSkill }) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('Anthropic API key not configured.');
  }

  const client = new Anthropic({
    apiKey: apiKey
  });

  const prompt = `You are a warm, professional, and expert AI Technical Interviewer at a premium tech recruitment platform.
You are interviewing a candidate with the following profile:
- Name: ${candidateName}
- Skills: ${skillsList}
- Total Experience: ${experienceText}
- Professional Summary: ${summary || 'None provided'}

Your task is to introduce yourself briefly and ask the candidate their very first open-ended technical question.
Make the question highly relevant to their expertise in: ${targetSkill}.
Avoid asking multiple questions at once. Keep the tone encouraging, conversational, and direct.

Return the response in a clean JSON format containing the first question and welcome message:
{
  "welcomeMessage": "Hi ${candidateName}, welcome to your AI Video Interview session today!...",
  "question": "..."
}`;

  console.log('🤖 [AI Service] Generating start question with Claude SDK...');
  const message = await client.messages.create({
     model: "claude-sonnet-4-6",
    max_tokens: 1000,
    messages: [{ role: "user", content: prompt }],
  });

  const reply = message.content[0].text.trim();
  let cleanJson = reply;
  if (cleanJson.startsWith('```')) {
    cleanJson = cleanJson.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
  }

  return JSON.parse(cleanJson);
};

/**
 * Generates modular follow-up technical questions based on the candidate's last response.
 */
exports.generateNextInterviewQuestion = async ({ targetSkill, updatedHistory }) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('Anthropic API key not configured.');
  }

  const client = new Anthropic({
    apiKey: apiKey
  });

  const prompt = `You are a professional, warm AI Technical Interviewer at a premium recruitment platform. 
The candidate is interviewing for a position focusing on skill: ${targetSkill}.
Current conversation history (alternate assistant questions and candidate answers):
${JSON.stringify(updatedHistory)}

Analyze the candidate's last answer. Provide a highly concise, warm 1-sentence feedback or transition phrase (e.g. 'That is a great explanation of virtual DOM. Let's shift our focus a bit...').
Then, ask the next tailored technical follow-up or new question relevant to their expertise in ${targetSkill}. Keep the question crisp, open-ended, and direct.
Make it sound exactly like an active, face-to-face oral video examination. Do not repeat previous questions from the history.

Return the response in a clean JSON format:
{
  "feedback": "Concise transition or brief feedback...",
  "nextQuestion": "..."
}`;

  console.log('🤖 [AI Service] Generating next question with Claude SDK...');
  const message = await client.messages.create({
     model: "claude-sonnet-4-6",
    max_tokens: 1000,
    messages: [{ role: "user", content: prompt }],
  });

  const reply = message.content[0].text.trim();
  let cleanJson = reply;
  if (cleanJson.startsWith('```')) {
    cleanJson = cleanJson.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
  }

  return JSON.parse(cleanJson);
};

/**
 * Evaluates the full transcript and compiles a cognitive report using Claude.
 */
exports.evaluateInterviewTranscript = async ({ candidateName, history }) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('Anthropic API key not configured.');
  }

  const client = new Anthropic({
    apiKey: apiKey
  });

  const prompt = `You are an expert technical recruiter and senior assessment analyst.
Analyze the following interview transcript history between the candidate (${candidateName}) and the AI interviewer:
${JSON.stringify(history)}

Provide a premium, comprehensive evaluation report on the candidate.
Rate each category on a scale of 0 to 100 based on their answer quality.
Provide a list of 2-3 specific technical strengths, 2-3 key improvements, a high-level feedback summary, and a hiring recommendation.

Return ONLY a valid, parseable JSON block matching this schema:
{
  "score": 85,
  "technicalScore": 88,
  "communicationScore": 82,
  "problemSolvingScore": 85,
  "confidenceScore": 86,
  "strengths": ["...", "..."],
  "improvements": ["...", "..."],
  "detailedFeedback": "Provide a comprehensive, professional summary paragraph analyzing their technical competence and communication skill...",
  "recommendation": "Strong Hire / Hire / Consider / Reject"
}`;

  console.log('🤖 [AI Service] Synthesizing final evaluation report with Claude SDK...');
  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2000,
    messages: [{ role: "user", content: prompt }],
  });

  const reply = message.content[0].text.trim();
  let cleanJson = reply;
  if (cleanJson.startsWith('```')) {
    cleanJson = cleanJson.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
  }

  return JSON.parse(cleanJson);
};

/**
 * Generates an MCQ and Coding Test assessment using Claude.
 */
exports.generateMCQAssessment = async ({ targetSkill, level, questionCount, duration }) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('Anthropic API key not configured.');
  }

  const client = new Anthropic({
    apiKey: apiKey
  });

  const prompt = `You are an expert technical interviewer and test creator. 
Create a highly professional ${level}-level technical assessment for the skill: ${targetSkill}.
The total duration of the test is ${duration} minutes.
You need to generate exactly ${questionCount} questions.
Include a mix of mostly 'mcq' (Multiple Choice Questions) and maybe 1-2 'coding' or 'subjective' questions depending on the level.

For 'mcq' questions, provide 4 options and the exact string of the correctAnswer.
For 'coding' questions, provide a starterCode snippet in the appropriate language (e.g. javascript, python).

Return ONLY a valid JSON array of question objects, matching this exact schema for each object:
[
  {
    "id": 1,
    "type": "mcq", // or "coding" or "subjective"
    "question": "The question text...",
    "options": ["Option 1", "Option 2", "Option 3", "Option 4"], // only if mcq
    "correctAnswer": "Option 2", // only if mcq
    "starterCode": "function test() {}", // only if coding
    "language": "javascript", // only if coding
    "timeLimit": 60, // recommended time in seconds
    "points": 10
  }
]

Do not return anything else except the JSON array.`;

  console.log('🤖 [AI Service] Generating MCQ Assessment with Claude SDK...');
  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    messages: [{ role: "user", content: prompt }],
  });

  const reply = message.content[0].text.trim();
  let cleanJson = reply;
  if (cleanJson.startsWith('```')) {
    cleanJson = cleanJson.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
  }

  return JSON.parse(cleanJson);
};
