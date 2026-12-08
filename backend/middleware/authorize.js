/**
 * Role-based authorization middleware factory.
 * Rejects requests with 403 if req.user.role is not among the allowed roles.
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not have permission for this action',
      });
    }
    return next();
  };
}

module.exports = authorize;
