function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Authentication required. Please log in.',
    });
  }
  next();
}

function requireRole(requiredRole) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Authentication required. Please log in.',
      });
    }

    if (req.session.user.role !== requiredRole) {
      return res.status(403).json({
        error: 'FORBIDDEN',
        message: `Forbidden: Requires ${requiredRole} access.`,
      });
    }

    next();
  };
}

module.exports = {
  requireLogin,
  requireRole,
};
