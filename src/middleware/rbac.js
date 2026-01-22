// Role hierarchy for permission checking
const roleHierarchy = {
  'superadmin': 6,
  'admin': 5,
  'manager': 4,
  'operations': 3,
  'agent': 2,
  'student': 1
};

const hasRole = (requiredRoles) => {
  return (req, res, next) => {
    try {
      if (!req.user || !req.user.role) {
        return res.status(401).json({
          success: false,
          error: {
            type: 'AuthenticationError',
            message: 'User authentication required'
          }
        });
      }

      const userRole = req.user.role.name;
      
      const rolesArray = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
      
      const hasRequiredRole = rolesArray.some(role => userRole === role);
      
      if (!hasRequiredRole) {
        return res.status(403).json({
          success: false,
          error: {
            type: 'AuthorizationError',
            message: 'Insufficient permissions'
          }
        });
      }

      next();
    } catch (error) {
      console.error('Authorization middleware error:', error);
      return res.status(500).json({
        success: false,
        error: {
          type: 'InternalServerError',
          message: 'Authorization check failed'
        }
      });
    }
  };
};

const hasMinimumRole = (minimumRole) => {
  return (req, res, next) => {
    try {
      if (!req.user || !req.user.role) {
        return res.status(401).json({
          success: false,
          error: {
            type: 'AuthenticationError',
            message: 'User authentication required'
          }
        });
      }

      const userRole = req.user.role.name;
      const userRoleLevel = roleHierarchy[userRole] || 0;
      const requiredRoleLevel = roleHierarchy[minimumRole] || 0;
      
      if (userRoleLevel < requiredRoleLevel) {
        return res.status(403).json({
          success: false,
          error: {
            type: 'AuthorizationError',
            message: 'Insufficient permissions'
          }
        });
      }

      next();
    } catch (error) {
      console.error('Authorization middleware error:', error);
      return res.status(500).json({
        success: false,
        error: {
          type: 'InternalServerError',
          message: 'Authorization check failed'
        }
      });
    }
  };
};

const requireApproval = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          type: 'AuthenticationError',
          message: 'User authentication required'
        }
      });
    }

    if (req.user.role.name === 'agent' && !req.user.isApproved) {
      return res.status(403).json({
        success: false,
        error: {
          type: 'AuthorizationError',
          message: 'Account pending approval'
        }
      });
    }

    next();
  } catch (error) {
    console.error('Approval middleware error:', error);
    return res.status(500).json({
      success: false,
      error: {
        type: 'InternalServerError',
        message: 'Approval check failed'
      }
    });
  }
};

module.exports = {
  authorize: hasRole,
  hasRole,
  hasMinimumRole,
  requireApproval,
  roleHierarchy
};