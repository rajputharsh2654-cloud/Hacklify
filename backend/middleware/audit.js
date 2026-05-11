const AuditEvent = require('../models/AuditEvent');

exports.logEvent = async (req, action, entityType, entityId, changes = null) => {
  try {
    await AuditEvent.create({
      user: req.user._id,
      action,
      entityType,
      entityId,
      changes,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('user-agent')
    });
  } catch (error) {
    console.error('Error logging audit event:', error);
  }
};

