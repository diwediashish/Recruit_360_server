const jwt = require('jsonwebtoken');
const Candidate = require('../models/Candidate');
const Assessment = require('../models/Assessment');
const assessmentService = require('../services/assessmentService');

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

// Helper to calculate profile completeness percentage (100% max)
const calculateProfileCompleteness = (candidate) => {
  let score = 0;
  
  // Contact Info (10%)
  if (candidate.phone && candidate.phone.trim() !== '') score += 5;
  if ((candidate.location && candidate.location.trim() !== '') || (candidate.city && candidate.city.trim() !== '')) score += 5;
  
  // Professional Details (15%)
  if (candidate.totalExperience && candidate.totalExperience !== '0') score += 5;
  if ((candidate.currentCTC && candidate.currentCTC.trim() !== '') || (candidate.expectedCTC && candidate.expectedCTC.trim() !== '')) score += 5;
  if (candidate.availability && candidate.availability.trim() !== '') score += 5;
  
  // Summary (10%)
  if (candidate.summary && candidate.summary.trim() !== '') score += 10;
  
  // Skills (15%)
  if (candidate.skills && candidate.skills.length > 0) score += 15;
  else if (candidate.primarySkills && candidate.primarySkills.length > 0) score += 15;
  
  // Experience (15%)
  if (candidate.experience && candidate.experience.length > 0) score += 15;
  
  // Education (10%)
  if (candidate.education && candidate.education.length > 0) score += 10;
  
  // Resume (15%)
  if ((candidate.resumeUrl && candidate.resumeUrl.trim() !== '') || candidate.resumeFile) score += 15;
  
  // Links (10%)
  if ((candidate.linkedin && candidate.linkedin.trim() !== '') || (candidate.github && candidate.github.trim() !== '') || (candidate.portfolio && candidate.portfolio.trim() !== '')) score += 10;
  
  return Math.min(100, score);
};

/**
 * Get Candidate Profile
 */
exports.getProfile = async (req, res, next) => {
  try {
    const candidateId = getCandidateIdFromToken(req);
    const candidate = await Candidate.findById(candidateId);
    
    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: 'No candidate profile found'
      });
    }

    // Dynamic completeness check
    const calculatedScore = calculateProfileCompleteness(candidate);
    if (candidate.profileCompleteness !== calculatedScore) {
      candidate.profileCompleteness = calculatedScore;
      await candidate.save();
    }

    res.status(200).json({
      success: true,
      candidate
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      message: error.message || 'Unauthorized access'
    });
  }
};

/**
 * Update Candidate Profile
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const candidateId = getCandidateIdFromToken(req);
    
    // Copy body and sanitize update
    const updateData = { ...req.body };
    delete updateData.password; // Do not allow password updates through this endpoint
    
    const updatedCandidate = await Candidate.findByIdAndUpdate(
      candidateId,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!updatedCandidate) {
      return res.status(404).json({
        success: false,
        message: 'Candidate profile not found'
      });
    }

    // Dynamic completeness recalculation
    const newScore = calculateProfileCompleteness(updatedCandidate);
    if (updatedCandidate.profileCompleteness !== newScore) {
      updatedCandidate.profileCompleteness = newScore;
      await updatedCandidate.save();
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully!',
      candidate: updatedCandidate
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to update profile'
    });
  }
};

/**
 * Get and dynamically generate candidate assessments based on their profile skills
 */
exports.getSkillsAssessments = async (req, res, next) => {
  try {
    const candidateId = getCandidateIdFromToken(req);
    const candidate = await Candidate.findById(candidateId);

    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Candidate not found' });
    }

    // If assessments already generated and exist, use them
    let activeAssessments = candidate.skillsAssessments || [];
    if (activeAssessments.length === 0) {
      // Dynamically generate assessments based on candidate's core/primary skills
      activeAssessments = assessmentService.generateAssessments(
        candidate.skills,
        candidate.primarySkills
      );
      // Save generated assessments to DB
      candidate.skillsAssessments = activeAssessments;
      await candidate.save();
    }

    // Load completed assessments from Assessment collection
    const completed = await Assessment.find({ candidate: candidateId });

    const availableAssessments = activeAssessments;

    // Extract and format all assessments from completed (both Video and MCQ)
    const completedAssessments = completed.map(assess => {
      return {
        id: assess._id.toString(),
        title: assess.title,
        category: assess.category || 'Other',
        level: assess.evaluation?.recommendation || 'Intermediate',
        questions: assess.type === 'Video' ? 5 : 20,
        duration: assess.duration || '15 mins',
        icon: assess.category === 'Frontend' ? 'Code' :
              assess.category === 'Backend' ? 'Database' :
              assess.category === 'Database' ? 'Server' :
              assess.category === 'DevOps' ? 'Terminal' : 'Award',
        tags: [assess.skill, assess.category || 'Other'],
        status: assess.status,
        company: 'Recruit 360 Certified',
        popularity: 95,
        description: assess.evaluation?.detailedFeedback || `Completed ${assess.type} assessment for ${assess.skill}.`,
        completion: 100,
        score: assess.score,
        timeSpent: assess.timeSpent,
        correctAnswers: assess.evaluation?.score !== undefined ? Math.round((assess.score || 0) * 20 / 100) : (assess.score || 0),
        completedAt: assess.completedAt ? assess.completedAt.toISOString() : new Date().toISOString()
      };
    });

    const allAssessments = [...availableAssessments, ...completedAssessments];

    res.status(200).json({
      success: true,
      assessments: allAssessments,
      availableAssessments,
      completedAssessments
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve skill assessments'
    });
  }
};

/**
 * Save assessment test scores
 */
exports.saveAssessmentResult = async (req, res, next) => {
  try {
    const candidateId = getCandidateIdFromToken(req);
    const { assessmentId, score, status, correctAnswers, totalQuestions, timeSpent } = req.body;

    const candidate = await Candidate.findById(candidateId);
    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Candidate profile not found' });
    }

    // Find the assessment details from candidate's template but DO NOT mutate it in the DB
    let assessments = candidate.skillsAssessments || [];
    let targetAssessment = assessments.find(a => a.id === assessmentId);

    if (!targetAssessment) {
      targetAssessment = {
        title: req.body.title || "Custom AI Assessment",
        category: req.body.category || "General",
        duration: "30 mins",
      };
    }

    // Create the assessment record in the separate Mongoose Assessment collection
    const skillName = targetAssessment.tags ? targetAssessment.tags[0] : (req.body.skill || targetAssessment.title.replace(' Certification Exam', ''));
    let category = targetAssessment.category || 'Other';
    const validCategories = ['Frontend', 'Backend', 'Database', 'DevOps', 'Other'];
    if (!validCategories.includes(category)) {
      category = 'Other';
    }

    await Assessment.create({
      candidate: candidateId,
      skill: skillName,
      title: targetAssessment.title,
      category: category,
      type: 'MCQ',
      score: score,
      status: status || (score >= 70 ? 'Passed' : 'Failed'),
      duration: targetAssessment.duration || '30 mins',
      timeSpent: timeSpent || '15:00',
      completedAt: new Date(),
      evaluation: {
        score: score,
        technicalScore: score,
        communicationScore: 100,
        problemSolvingScore: score,
        confidenceScore: 100,
        strengths: [`Scored ${score}% in the MCQ testing functional knowledge.`],
        improvements: [score < 90 ? 'Review advanced topics to secure a higher percentage.' : 'Maintain your strong technical performance.'],
        detailedFeedback: `Candidate completed the MCQ-based ${skillName} technical assessment, scoring ${score}%.`,
        recommendation: score >= 70 ? 'Strong Hire' : 'Consider'
      }
    });

    res.status(200).json({
      success: true,
      message: 'Assessment score saved successfully!',
      assessments
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to save assessment score'
    });
  }
};
