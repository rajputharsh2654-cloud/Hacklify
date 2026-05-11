const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a team name'],
    trim: true
  },
  hackathon: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hackathon',
    required: true
  },
  leader: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  inviteCode: {
    type: String,
    unique: true,
    sparse: true,
    default: null
  },
  status: {
    type: String,
    enum: ['forming', 'active', 'disqualified', 'completed'],
    default: 'forming'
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

teamSchema.index({ hackathon: 1, inviteCode: 1 });
teamSchema.index({ leader: 1 });

// Generate unique invite code before saving
teamSchema.pre('save', async function(next) {
  try {
    // Only generate if inviteCode is not already set
    if (this.inviteCode) {
      return next();
    }

    const generateCode = () => {
      return Math.random().toString(36).substring(2, 8).toUpperCase();
    };
    
    let code = generateCode();
    let exists = await this.constructor.findOne({ inviteCode: code });
    let attempts = 0;
    const maxAttempts = 10;
    
    while (exists && attempts < maxAttempts) {
      code = generateCode();
      exists = await this.constructor.findOne({ inviteCode: code });
      attempts++;
    }
    
    if (exists) {
      return next(new Error('Failed to generate unique invite code after multiple attempts'));
    }
    
    this.inviteCode = code;
    console.log('Generated invite code:', code);
    next();
  } catch (error) {
    console.error('Error in invite code generation:', error);
    next(error);
  }
});

module.exports = mongoose.model('Team', teamSchema);

