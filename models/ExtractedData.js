const mongoose = require('mongoose');

const extractedDataSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    default: ""
  },
  location: {
    type: String,
    default: ""
  },
  dateOfBirth: {
    type: String,
    default: ""
  },
  gender: {
    type: String,
    default: ""
  },
  nationality: {
    type: String,
    default: ""
  },
  maritalStatus: {
    type: String,
    default: ""
  },
  address: {
    type: String,
    default: ""
  },
  city: {
    type: String,
    default: ""
  },
  state: {
    type: String,
    default: ""
  },
  pincode: {
    type: String,
    default: ""
  },
  currentCTC: {
    type: String,
    default: ""
  },
  expectedCTC: {
    type: String,
    default: ""
  },
  availability: {
    type: String,
    default: "Immediate"
  },
  totalExperience: {
    type: String,
    default: "0"
  },
  summary: {
    type: String,
    default: ""
  },
  jobType: {
    type: mongoose.Schema.Types.Mixed,
    default: []
  },
  workMode: {
    type: mongoose.Schema.Types.Mixed,
    default: []
  },
  preferredLocation: {
    type: String,
    default: ""
  },
  github: {
    type: String,
    default: ""
  },
  linkedin: {
    type: String,
    default: ""
  },
  portfolio: {
    type: String,
    default: ""
  },
  twitter: {
    type: String,
    default: ""
  },
  interviewSlots: {
    type: mongoose.Schema.Types.Mixed,
    default: []
  },
  isFresher: {
    type: Boolean,
    default: false
  },
  resumeFile: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  resumeUrl: {
    type: String,
    default: ""
  },
  skills: {
    type: mongoose.Schema.Types.Mixed,
    default: []
  },
  primarySkills: {
    type: mongoose.Schema.Types.Mixed,
    default: []
  },
  additionalSkills: {
    type: mongoose.Schema.Types.Mixed,
    default: []
  },
  skillsAssessments: {
    type: mongoose.Schema.Types.Mixed,
    default: []
  },
  experience: {
    type: mongoose.Schema.Types.Mixed,
    default: []
  },
  education: {
    type: mongoose.Schema.Types.Mixed,
    default: []
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('ExtractedData', extractedDataSchema);
