const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  challenge: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Challenge',
    required: true
  },
  hackathon: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hackathon',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Please provide a submission title'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Please provide a submission description']
  },
  repositoryUrl: {
    type: String,
    trim: true
  },
  demoUrl: {
    type: String,
    trim: true
  },
  videoUrl: {
    type: String,
    trim: true
  },
  attachments: [{
    filename: String,
    url: String,
    type: String,
    size: Number
  }],
  technologies: [{
    type: String,
    trim: true
  }],
  status: {
    type: String,
    enum: ['draft', 'submitted', 'under-review', 'judged'],
    default: 'draft'
  },
  submittedAt: {
    type: Date
  },
  submittedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

submissionSchema.index({ team: 1, challenge: 1 });
submissionSchema.index({ hackathon: 1, status: 1 });

module.exports = mongoose.model('Submission', submissionSchema);

