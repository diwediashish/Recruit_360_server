const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const candidateSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email address']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters long'],
    select: false // Do not return password by default in queries
  },
  phone: {
    type: String,
    trim: true,
    default: ""
  },
  location: {
    type: String,
    trim: true,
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
  },
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  otp: {
    type: String
  },
  otpExpires: {
    type: Date
  },
  profileCompleteness: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Hash password before saving
candidateSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
candidateSchema.methods.comparePassword = async function (candidatePassword, userPassword) {
  return await bcrypt.compare(candidatePassword, userPassword);
};

module.exports = mongoose.model('Candidate', candidateSchema);
