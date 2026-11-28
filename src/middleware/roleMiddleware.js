// Role-based access control middleware
// These middlewares check if the logged-in user has the correct role

// Only customers can access routes protected by this middleware
const customerOnly = (req, res, next) => {
  if (req.user.role !== 'CUSTOMER') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Customers only.'
    });
  }
  next();
};

// Only staff members can access routes protected by this middleware
const staffOnly = (req, res, next) => {
  if (req.user.role !== 'STAFF') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Staff only.'
    });
  }
  next();
};

module.exports = { customerOnly, staffOnly };
