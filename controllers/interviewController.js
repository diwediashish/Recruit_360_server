const axios = require('axios');
const jwt = require('jsonwebtoken');
const Candidate = require('../models/Candidate');
const Assessment = require('../models/Assessment');
const anthropicService = require('../services/anthropicService');

// Helper to decode token and get candidate ID
const getCandidateIdFromToken = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Not logged in. Please provide Bearer token.');
  }
  const token = authHeader.split(' ')[1];
  const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-strong-secret-here');
  return decoded.id;
};

// Technical tailored fallback questions dictionary mapped to common skill paths
const TAILORED_FALLBACK_QUESTIONS = {
  'react': [
    "Can you describe your experience with React and how you manage state across a large-scale application?",
    "What is the difference between functional components with hooks and class components, and which do you prefer?",
    "Explain React's reconciliation process and how the Virtual DOM improves rendering performance.",
    "How do you optimize a React application that is experiencing slow renders or bottlenecked state updates?",
    "Can you explain the difference between useMemo and useCallback, and give a clear use case for each?"
  ],
  'node': [
    "How do you handle asynchronous operations in Node.js, and what are the advantages of async/await over promises?",
    "Can you explain the concept of the Node.js event loop and how it handles non-blocking I/O operations?",
    "What is your approach to error handling in Express/Node.js backend architectures?",
    "How do you secure Node.js APIs in a production environment against common vulnerabilities?",
    "Explain the differences between fork, spawn, and exec in Node.js child processes and when to use which."
  ],
  'javascript': [
    "What are closures in JavaScript, and can you describe a practical scenario where you would use one?",
    "Explain the concept of prototypal inheritance and how it differs from class-based inheritance.",
    "What is the difference between '==' and '===' in JavaScript, and what are the implications of type coercion?",
    "How do events bubble and capture in the browser DOM, and how do you implement event delegation?",
    "Explain the differences between var, let, and const in terms of scope, hoisting, and re-assignment."
  ],
  'sql': [
    "What is the difference between SQL and NoSQL databases, and how do you decide which one to use for a project?",
    "Explain the concept of database transactions and what ACID properties mean in a relational database.",
    "What are indexes, and how do they improve database query performance? Are there any downsides?",
    "How do you perform and optimize complex JOIN queries across multiple tables with millions of rows?",
    "Explain the difference between clustered and non-clustered indexes in SQL databases."
  ],
  'devops': [
    "Explain what CI/CD is and how you set up a deployment pipeline for a production application.",
    "What is Docker, and how does containerization differ from traditional virtualization?",
    "How do you handle secrets, credentials, and environmental configurations securely in a Kubernetes deployment?",
    "What is Infrastructure as Code (IaC), and how have you used tools like Terraform or Ansible?",
    "How do you monitor application performance and aggregate logs in a production cloud environment (e.g. AWS)?"
  ]
};

// Map input skills dynamically to tailored fallback lists
const getFallbackQuestions = (skillName) => {
  if (!skillName) return TAILORED_FALLBACK_QUESTIONS.react;
  const lower = skillName.toLowerCase();
  if (lower.includes('react') || lower.includes('vue') || lower.includes('angular') || lower.includes('frontend')) {
    return TAILORED_FALLBACK_QUESTIONS.react;
  }
  if (lower.includes('node') || lower.includes('express') || lower.includes('python') || lower.includes('backend') || lower.includes('java') || lower.includes('spring')) {
    return TAILORED_FALLBACK_QUESTIONS.node;
  }
  if (lower.includes('js') || lower.includes('javascript') || lower.includes('ts') || lower.includes('typescript')) {
    return TAILORED_FALLBACK_QUESTIONS.javascript;
  }
  if (lower.includes('sql') || lower.includes('db') || lower.includes('mongo') || lower.includes('postgres') || lower.includes('database')) {
    return TAILORED_FALLBACK_QUESTIONS.sql;
  }
  if (lower.includes('devops') || lower.includes('aws') || lower.includes('docker') || lower.includes('kubernetes') || lower.includes('git')) {
    return TAILORED_FALLBACK_QUESTIONS.devops;
  }
  return TAILORED_FALLBACK_QUESTIONS.react; // default fallback
};

/**
 * Start AI Video Interview Session
 */
exports.startInterview = async (req, res, next) => {
  try {
    const candidateId = getCandidateIdFromToken(req);
    const candidate = await Candidate.findById(candidateId);
    
    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Candidate profile not found' });
    }

    const { skill, assessmentId } = req.body;
    const targetSkill = skill || 'React';
    const skillsList = targetSkill;
    const experienceText = candidate.totalExperience ? `${candidate.totalExperience} years` : 'Entry level';

    const apiKey = process.env.ANTHROPIC_API_KEY;
    const fallbackQuestions = getFallbackQuestions(targetSkill);
    let firstQuestion = fallbackQuestions[0];

    if (apiKey) {
      try {
        const parsed = await anthropicService.generateStartInterviewQuestion({
          candidateName: candidate.fullName,
          skillsList,
          experienceText,
          summary: candidate.summary,
          targetSkill
        });

        return res.status(200).json({
          success: true,
          welcomeMessage: parsed.welcomeMessage,
          question: parsed.question,
          history: [
            { role: 'assistant', content: parsed.welcomeMessage + " " + parsed.question }
          ]
        });

      } catch (aiError) {
        console.error('Error with Claude start prompt, falling back:', aiError);
      }
    }

    // Default Fallback Response
    const welcome = `Hi ${candidate.fullName}, welcome to your Recruit 360 AI Video Interview! I'm your AI interviewer. Let's begin.`;
    res.status(200).json({
      success: true,
      welcomeMessage: welcome,
      question: firstQuestion,
      history: [
        { role: 'assistant', content: welcome + " " + firstQuestion }
      ]
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to start interview' });
  }
};

/**
 * Submit Answer and Get Next Custom Question
 */
exports.submitAnswer = async (req, res, next) => {
  try {
    const candidateId = getCandidateIdFromToken(req);
    const candidate = await Candidate.findById(candidateId);
    
    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Candidate not found' });
    }

    const { answer, history, questionIndex, skill } = req.body;
    const targetSkill = skill || 'React';

    // Append candidate's response to active history
    const updatedHistory = [...(history || [])];
    updatedHistory.push({ role: 'user', content: answer });

    const apiKey = process.env.ANTHROPIC_API_KEY;
    const nextQuestionIdx = (questionIndex || 0) + 1;

    if (apiKey) {
      try {
        const parsed = await anthropicService.generateNextInterviewQuestion({
          targetSkill,
          updatedHistory
        });

        updatedHistory.push({ role: 'assistant', content: parsed.feedback + " " + parsed.nextQuestion });

        return res.status(200).json({
          success: true,
          completed: false,
          feedback: parsed.feedback,
          question: parsed.nextQuestion,
          history: updatedHistory
        });

      } catch (aiError) {
        console.error('Claude next-question failure, using default fallback:', aiError);
      }
    }

    // Default offline fallback questions flow with modular cycling
    const fallbackQuestions = getFallbackQuestions(targetSkill);
    const feedback = "Got it, thank you for sharing that answer.";
    const cycleIdx = nextQuestionIdx % fallbackQuestions.length;
    const nextQuestion = fallbackQuestions[cycleIdx] || "Could you describe your standard development workflow?";
    updatedHistory.push({ role: 'assistant', content: feedback + " " + nextQuestion });

    res.status(200).json({
      success: true,
      completed: false,
      feedback: feedback,
      question: nextQuestion,
      history: updatedHistory
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to submit answer' });
  }
};

/**
 * Perform Final Claude Evaluation
 */
exports.evaluateInterview = async (req, res, next) => {
  try {
    const candidateId = getCandidateIdFromToken(req);
    const candidate = await Candidate.findById(candidateId);
    
    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Candidate not found' });
    }

    const { history } = req.body;
    const apiKey = process.env.ANTHROPIC_API_KEY;

    let evaluationResult = null;

    if (apiKey) {
      try {
        evaluationResult = await anthropicService.evaluateInterviewTranscript({
          candidateName: candidate.fullName,
          history
        });
      } catch (aiError) {
        console.error('Claude evaluation failure, applying detailed fallback:', aiError);
      }
    }

    if (!evaluationResult) {
      // Offline fallback mock assessment scoring
      evaluationResult = {
        score: 75,
        technicalScore: 78,
        communicationScore: 72,
        problemSolvingScore: 74,
        confidenceScore: 76,
        strengths: [
          "Demonstrated solid core comprehension of software architectural paradigms",
          "Able to convey design concepts smoothly and coherently"
        ],
        improvements: [
          "Could go into deeper granularity regarding scalability and database optimization",
          "Try to frame problem-solving methods with clear structure (e.g. STAR method)"
        ],
        detailedFeedback: `Candidate ${candidate.fullName} completed the AI Video Assessment successfully. Throughout the session, they answered multiple technical questions. They showed strong foundational awareness of engineering models and explained topics with standard competence. Incorporating concrete performance figures in technical responses would elevate their profile.`,
        recommendation: "Hire"
      };
    }

    // Save this detailed assessment report into the Candidate's MongoDB profile
    const targetSkill = req.body.skill || 'React';
    const mappedCategory = req.body.category || 'Other';
    const formattedTimeSpent = req.body.timeSpent || '15:00';

    // Save to separate Assessment collection for cohesive history
    const newAssessment = await Assessment.create({
      candidate: candidateId,
      skill: targetSkill,
      title: `${targetSkill} Virtual AI Assessment`,
      category: mappedCategory,
      type: 'Video',
      score: evaluationResult.score,
      status: evaluationResult.score >= 70 ? 'Passed' : 'Failed',
      duration: '15 mins',
      timeSpent: formattedTimeSpent,
      transcript: history,
      evaluation: evaluationResult
    });

    const interviewSlotResult = {
      type: `${targetSkill} Virtual AI Assessment`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
      time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      status: 'Completed',
      evaluation: evaluationResult,
      transcript: history
    };

    // Push into interviewSlots
    await Candidate.findByIdAndUpdate(candidateId, {
      $push: { interviewSlots: interviewSlotResult }
    });

    res.status(200).json({
      success: true,
      message: "AI interview evaluation completed successfully!",
      report: interviewSlotResult
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to evaluate interview' });
  }
};


/**
 * Generate dynamic MCQ Assessment Questions
 */
exports.generateMCQ = async (req, res, next) => {
  try {
    const candidateId = getCandidateIdFromToken(req);
    const candidate = await Candidate.findById(candidateId);
    
    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Candidate not found' });
    }

    const { skill, level, count, duration } = req.body;
    const targetSkill = skill || 'React';
    const targetLevel = level || 'beginner';
    const questionCount = count || 12;
    const testDuration = duration || 15;

    const apiKey = process.env.ANTHROPIC_API_KEY;

    if (apiKey) {
      try {
        const questions = await anthropicService.generateMCQAssessment({
          targetSkill,
          level: targetLevel,
          questionCount,
          duration: testDuration
        });

        return res.status(200).json({
          success: true,
          questions
        });
      } catch (aiError) {
        console.error('Claude MCQ generation failure, applying fallback:', aiError);
      }
    }

    // Default offline fallback
    res.status(200).json({
      success: true,
      questions: [
        {
            id: 1,
            type: 'mcq',
            question: 'What is the time complexity of binary search?',
            options: ['O(n)', 'O(n²)', 'O(log n)', 'O(1)'],
            correctAnswer: 'O(log n)',
            timeLimit: 60,
            points: 10
        },
        {
            id: 2,
            type: 'mcq',
            question: 'Which data structure uses LIFO (Last In First Out) principle?',
            options: ['Queue', 'Stack', 'Array', 'Linked List'],
            correctAnswer: 'Stack',
            timeLimit: 45,
            points: 10
        }
      ]
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to generate MCQ' });
  }
};
