const express = require('express');
const interviewController = require('../controllers/interviewController');
const router = express.Router();

// AI Video Interview endpoints
router.post('/start', interviewController.startInterview);
router.post('/answer', interviewController.submitAnswer);
router.post('/evaluate', interviewController.evaluateInterview);

// AI MCQ Interview endpoints
router.post('/mcq/generate', interviewController.generateMCQ);

module.exports = router;
