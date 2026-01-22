const { verifyAccessToken } = require('../config/jwt');
const User = require('../models/User');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: {
          type: 'AuthenticationError',
          message: 'Access token is required'
        }
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    try {
      const decoded = verifyAccessToken(token);
      
      const user = await User.findById(decoded.userId).populate('role');
      
      if (!user) {
        return res.status(401).json({
          success: false,
          error: {
            type: 'AuthenticationError',
            message: 'User not found'
          }
        });
      }

      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          error: {
            type: 'AuthenticationError',
            message: 'User account is inactive'
          }
        });
      }

      req.user = user;
      next();
      
    } catch (jwtError) {
      return res.status(401).json({
        success: false,
        error: {
          type: 'AuthenticationError',
          message: 'Invalid or expired token'
        }
      });
    }
    
  } catch (error) {
    console.error('Authentication middleware error:', error);
    return res.status(500).json({
      success: false,
      error: {
        type: 'InternalServerError',
        message: 'Authentication failed'
      }
    });
  }
};

module.exports = { authenticate };