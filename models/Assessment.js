const mongoose = require('mongoose');

const assessmentSchema = new mongoose.Schema({
  candidate: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Candidate',
    required: true
  },
  skill: {
    type: String,
    required: true,
    trim: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    default: 'Other',
    enum: ['Frontend', 'Backend', 'Database', 'DevOps', 'Other']
  },
  type: {
    type: String,
    required: true,
    enum: ['Video', 'MCQ'],
    default: 'Video'
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  status: {
    type: String,
    required: true,
    enum: ['Passed', 'Failed', 'Completed'],
    default: 'Completed'
  },
  duration: {
    type: String,
    default: '15 mins'
  },
  timeSpent: {
    type: String,
    default: '00:00'
  },
  transcript: {
    type: mongoose.Schema.Types.Mixed,
    default: []
  },
  evaluation: {
    score: Number,
    technicalScore: Number,
    communicationScore: Number,
    problemSolvingScore: Number,
    confidenceScore: Number,
    strengths: {
      type: [String],
      default: []
    },
    improvements: {
      type: [String],
      default: []
    },
    detailedFeedback: String,
    recommendation: String
  },
  completedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Assessment', assessmentSchema);
