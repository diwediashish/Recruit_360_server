const express = require('express');
const candidateController = require('../controllers/candidateController');
const router = express.Router();

// Profile endpoints
router.get('/profile', candidateController.getProfile);
router.put('/profile', candidateController.updateProfile);

// Assessment endpoints
router.get('/assessments', candidateController.getSkillsAssessments);
router.post('/save-assessment', candidateController.saveAssessmentResult);

module.exports = router;
