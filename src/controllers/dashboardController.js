const dashboardService = require('../services/dashboardService');
const { createSuccessResponse } = require('../utils/responses');

const getDashboard = async (req, res, next) => {
  try {
    const dashboardData = await dashboardService.getDashboardByRole(req.user, req);

    res.status(200).json(createSuccessResponse(
      'Dashboard data retrieved successfully',
      dashboardData
    ));
  } catch (error) {
    next(error);
  }
};

const getStudentDashboard = async (req, res, next) => {
  try {
    // Only students can access student dashboard, or admins for testing
    const userRole = req.user.role.name;
    if (userRole !== 'student' && !['admin', 'superadmin'].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to student dashboard'
      });
    }

    const dashboardData = await dashboardService.getStudentDashboard(req.user, req);

    res.status(200).json(createSuccessResponse(
      'Student dashboard data retrieved successfully',
      dashboardData
    ));
  } catch (error) {
    next(error);
  }
};

const getAgentDashboard = async (req, res, next) => {
  try {
    // Only agents can access agent dashboard, or admins for testing
    const userRole = req.user.role.name;
    if (userRole !== 'agent' && !['admin', 'superadmin'].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to agent dashboard'
      });
    }

    const dashboardData = await dashboardService.getAgentDashboard(req.user, req);

    res.status(200).json(createSuccessResponse(
      'Agent dashboard data retrieved successfully',
      dashboardData
    ));
  } catch (error) {
    next(error);
  }
};

const getOperationsDashboard = async (req, res, next) => {
  try {
    // Only operations staff can access operations dashboard, or admins
    const userRole = req.user.role.name;
    if (!['operations', 'manager', 'admin', 'superadmin'].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to operations dashboard'
      });
    }

    const dashboardData = await dashboardService.getOperationsDashboard(req.user, req);

    res.status(200).json(createSuccessResponse(
      'Operations dashboard data retrieved successfully',
      dashboardData
    ));
  } catch (error) {
    next(error);
  }
};

const getManagerDashboard = async (req, res, next) => {
  try {
    // Only managers and admins can access manager dashboard
    const userRole = req.user.role.name;
    if (!['manager', 'admin', 'superadmin'].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to manager dashboard'
      });
    }

    const dashboardData = await dashboardService.getManagerDashboard(req.user, req);

    res.status(200).json(createSuccessResponse(
      'Manager dashboard data retrieved successfully',
      dashboardData
    ));
  } catch (error) {
    next(error);
  }
};

const getAdminDashboard = async (req, res, next) => {
  try {
    // Only admins can access admin dashboard
    const userRole = req.user.role.name;
    if (!['admin', 'superadmin'].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to admin dashboard'
      });
    }

    const dashboardData = await dashboardService.getAdminDashboard(req.user, req);

    res.status(200).json(createSuccessResponse(
      'Admin dashboard data retrieved successfully',
      dashboardData
    ));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboard,
  getStudentDashboard,
  getAgentDashboard,
  getOperationsDashboard,
  getManagerDashboard,
  getAdminDashboard
};