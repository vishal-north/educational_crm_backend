const User = require('../models/User');
const Application = require('../models/Application');
const Course = require('../models/Course');
const University = require('../models/University');
const Task = require('../models/Task');
const Commission = require('../models/Commission');
const Document = require('../models/Document');
const Resource = require('../models/Resource');
const { logResourceAccess, ACTIVITY_ACTIONS, RESOURCE_TYPES } = require('../utils/logger');
const { createAuthorizationError } = require('../utils/errors');

const getStudentDashboard = async (currentUser, req = null) => {
  const studentId = currentUser._id;

  // Get application summaries
  const applicationStats = await Application.aggregate([
    { $match: { student: studentId } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  // Get recent applications
  const recentApplications = await Application.find({ student: studentId })
    .populate({
      path: 'course',
      select: 'name level',
      populate: {
        path: 'university',
        select: 'name country'
      }
    })
    .populate('agent', 'name email')
    .sort({ createdAt: -1 })
    .limit(5);

  // Get document count
  const documentCount = await Document.countDocuments({ user: studentId });

  // Get my tasks
  const myTasks = await Task.find({ assignedTo: studentId })
    .sort({ dueDate: 1 })
    .limit(5);

  // Format application stats
  const applicationSummary = {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    in_progress: 0
  };

  applicationStats.forEach(stat => {
    applicationSummary[stat._id] = stat.count;
    applicationSummary.total += stat.count;
  });

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.DASHBOARD, null, ACTIVITY_ACTIONS.READ, req);

  return {
    role: 'student',
    applicationSummary,
    recentApplications,
    documentCount,
    myTasks,
    alerts: generateStudentAlerts(recentApplications, myTasks)
  };
};

const getAgentDashboard = async (currentUser, req = null) => {
  const agentId = currentUser._id;

  // Get student count managed by agent
  const studentCount = await Application.distinct('student', { agent: agentId }).then(students => students.length);

  // Get application stats for agent's students
  const applicationStats = await Application.aggregate([
    { $match: { agent: agentId } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  // Get commission summary
  const commissionStats = await Commission.aggregate([
    { $match: { agent: agentId } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$amount' }
      }
    }
  ]);

  // Get recent applications
  const recentApplications = await Application.find({ agent: agentId })
    .populate('student', 'name email')
    .populate({
      path: 'course',
      select: 'name level',
      populate: {
        path: 'university',
        select: 'name country'
      }
    })
    .sort({ createdAt: -1 })
    .limit(10);

  // Get my tasks
  const myTasks = await Task.find({ assignedTo: agentId })
    .sort({ dueDate: 1 })
    .limit(5);

  // Format stats
  const applicationSummary = {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    in_progress: 0
  };

  applicationStats.forEach(stat => {
    applicationSummary[stat._id] = stat.count;
    applicationSummary.total += stat.count;
  });

  const commissionSummary = {
    totalEarnings: 0,
    pendingAmount: 0,
    paidAmount: 0,
    pendingCount: 0,
    paidCount: 0
  };

  commissionStats.forEach(stat => {
    if (stat._id === 'pending') {
      commissionSummary.pendingAmount = stat.totalAmount;
      commissionSummary.pendingCount = stat.count;
    } else if (stat._id === 'paid') {
      commissionSummary.paidAmount = stat.totalAmount;
      commissionSummary.paidCount = stat.count;
    }
    commissionSummary.totalEarnings += stat.totalAmount;
  });

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.DASHBOARD, null, ACTIVITY_ACTIONS.READ, req);

  return {
    role: 'agent',
    studentCount,
    applicationSummary,
    commissionSummary,
    recentApplications,
    myTasks,
    alerts: generateAgentAlerts(recentApplications, myTasks, commissionSummary)
  };
};

const getOperationsDashboard = async (currentUser, req = null) => {
  // Get task queue statistics
  const taskStats = await Task.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  // Get application processing queue
  const applicationQueue = await Application.find({ status: { $in: ['pending', 'in_progress'] } })
    .populate('student', 'name email')
    .populate('agent', 'name email')
    .populate({
      path: 'course',
      select: 'name level',
      populate: {
        path: 'university',
        select: 'name country'
      }
    })
    .sort({ createdAt: 1 })
    .limit(20);

  // Get my assigned tasks
  const myTasks = await Task.find({ assignedTo: currentUser._id })
    .sort({ dueDate: 1 })
    .limit(10);

  // Get unassigned tasks
  const unassignedTasks = await Task.find({ assignedTo: null })
    .sort({ createdAt: 1 })
    .limit(10);

  // Get document verification queue
  const documentsToReview = await Document.find({})
    .populate('user', 'name email')
    .populate('application', 'status')
    .sort({ createdAt: 1 })
    .limit(15);

  // Format task stats
  const taskSummary = {
    total: 0,
    pending: 0,
    in_progress: 0,
    completed: 0,
    unassigned: 0
  };

  taskStats.forEach(stat => {
    taskSummary[stat._id] = stat.count;
    taskSummary.total += stat.count;
  });

  taskSummary.unassigned = await Task.countDocuments({ assignedTo: null });

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.DASHBOARD, null, ACTIVITY_ACTIONS.READ, req);

  return {
    role: 'operations',
    taskSummary,
    applicationQueue,
    myTasks,
    unassignedTasks,
    documentsToReview,
    alerts: generateOperationsAlerts(applicationQueue, myTasks, unassignedTasks)
  };
};

const getManagerDashboard = async (currentUser, req = null) => {
  // Get team performance metrics
  const agentPerformance = await Application.aggregate([
    {
      $match: { agent: { $exists: true } }
    },
    {
      $group: {
        _id: '$agent',
        totalApplications: { $sum: 1 },
        approvedApplications: {
          $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
        }
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'agent'
      }
    },
    {
      $unwind: '$agent'
    },
    {
      $project: {
        agentName: '$agent.name',
        agentEmail: '$agent.email',
        totalApplications: 1,
        approvedApplications: 1,
        approvalRate: {
          $cond: [
            { $gt: ['$totalApplications', 0] },
            { $multiply: [{ $divide: ['$approvedApplications', '$totalApplications'] }, 100] },
            0
          ]
        }
      }
    },
    { $sort: { totalApplications: -1 } },
    { $limit: 10 }
  ]);

  // Get overall system statistics
  const systemStats = await Promise.all([
    User.countDocuments({ 'role.name': 'student' }),
    User.countDocuments({ 'role.name': 'agent' }),
    Application.countDocuments(),
    Course.countDocuments(),
    University.countDocuments(),
    Task.countDocuments({ status: { $ne: 'completed' } })
  ]);

  const [studentCount, agentCount, applicationCount, courseCount, universityCount, pendingTaskCount] = systemStats;

  // Get recent applications for approval
  const applicationsForApproval = await Application.find({ status: 'pending' })
    .populate('student', 'name email')
    .populate('agent', 'name email')
    .populate({
      path: 'course',
      select: 'name level fees',
      populate: {
        path: 'university',
        select: 'name country'
      }
    })
    .sort({ createdAt: 1 })
    .limit(15);

  // Get commission approvals needed
  const commissionsForApproval = await Commission.find({ status: 'pending' })
    .populate('agent', 'name email')
    .populate({
      path: 'application',
      populate: [
        { path: 'student', select: 'name' },
        { path: 'course', select: 'name' }
      ]
    })
    .sort({ createdAt: 1 })
    .limit(10);

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.DASHBOARD, null, ACTIVITY_ACTIONS.READ, req);

  return {
    role: 'manager',
    systemOverview: {
      studentCount,
      agentCount,
      applicationCount,
      courseCount,
      universityCount,
      pendingTaskCount
    },
    agentPerformance,
    applicationsForApproval,
    commissionsForApproval,
    alerts: generateManagerAlerts(applicationsForApproval, commissionsForApproval, pendingTaskCount)
  };
};

const getAdminDashboard = async (currentUser, req = null) => {
  // Get comprehensive system statistics
  const userStats = await User.aggregate([
    {
      $lookup: {
        from: 'roles',
        localField: 'role',
        foreignField: '_id',
        as: 'roleInfo'
      }
    },
    {
      $unwind: '$roleInfo'
    },
    {
      $group: {
        _id: '$roleInfo.name',
        count: { $sum: 1 },
        activeCount: {
          $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
        },
        approvedCount: {
          $sum: { $cond: [{ $eq: ['$isApproved', true] }, 1, 0] }
        }
      }
    }
  ]);

  // Get application statistics by status and time
  const applicationStats = await Application.aggregate([
    {
      $group: {
        _id: {
          status: '$status',
          month: { $month: '$createdAt' },
          year: { $year: '$createdAt' }
        },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id.year': -1, '_id.month': -1 } }
  ]);

  // Get top universities by application count
  const topUniversities = await Application.aggregate([
    {
      $lookup: {
        from: 'courses',
        localField: 'course',
        foreignField: '_id',
        as: 'courseInfo'
      }
    },
    {
      $unwind: '$courseInfo'
    },
    {
      $lookup: {
        from: 'universities',
        localField: 'courseInfo.university',
        foreignField: '_id',
        as: 'universityInfo'
      }
    },
    {
      $unwind: '$universityInfo'
    },
    {
      $group: {
        _id: '$universityInfo._id',
        universityName: { $first: '$universityInfo.name' },
        country: { $first: '$universityInfo.country' },
        applicationCount: { $sum: 1 }
      }
    },
    { $sort: { applicationCount: -1 } },
    { $limit: 10 }
  ]);

  // Get system activity summary
  const resourceCounts = await Promise.all([
    Course.countDocuments(),
    University.countDocuments(),
    Document.countDocuments(),
    Resource.countDocuments(),
    Task.countDocuments(),
    Commission.countDocuments()
  ]);

  const [courseCount, universityCount, documentCount, resourceCount, taskCount, commissionCount] = resourceCounts;

  // Get recent system activity (users needing approval)
  const usersNeedingApproval = await User.find({ 
    isApproved: false,
    'roleInfo.name': 'agent'
  })
    .populate('role', 'name')
    .sort({ createdAt: 1 })
    .limit(10);

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.DASHBOARD, null, ACTIVITY_ACTIONS.READ, req);

  return {
    role: 'admin',
    userStatistics: userStats,
    applicationStatistics: applicationStats,
    topUniversities,
    systemResources: {
      courseCount,
      universityCount,
      documentCount,
      resourceCount,
      taskCount,
      commissionCount
    },
    usersNeedingApproval,
    alerts: generateAdminAlerts(usersNeedingApproval, applicationStats)
  };
};

// Helper functions for generating role-specific alerts
const generateStudentAlerts = (applications, tasks) => {
  const alerts = [];
  
  // Check for pending applications
  const pendingApps = applications.filter(app => app.status === 'pending');
  if (pendingApps.length > 0) {
    alerts.push({
      type: 'info',
      message: `You have ${pendingApps.length} application(s) pending review`
    });
  }

  // Check for overdue tasks
  const overdueTasks = tasks.filter(task => task.dueDate && new Date(task.dueDate) < new Date());
  if (overdueTasks.length > 0) {
    alerts.push({
      type: 'warning',
      message: `You have ${overdueTasks.length} overdue task(s)`
    });
  }

  return alerts;
};

const generateAgentAlerts = (applications, tasks, commissions) => {
  const alerts = [];
  
  // Check for pending commissions
  if (commissions.pendingCount > 0) {
    alerts.push({
      type: 'info',
      message: `You have ${commissions.pendingCount} pending commission(s) worth $${commissions.pendingAmount.toFixed(2)}`
    });
  }

  // Check for recent application updates
  const recentUpdates = applications.filter(app => {
    const daysSinceUpdate = (new Date() - new Date(app.updatedAt)) / (1000 * 60 * 60 * 24);
    return daysSinceUpdate <= 1 && app.status !== 'pending';
  });

  if (recentUpdates.length > 0) {
    alerts.push({
      type: 'success',
      message: `${recentUpdates.length} application(s) updated in the last 24 hours`
    });
  }

  return alerts;
};

const generateOperationsAlerts = (applicationQueue, myTasks, unassignedTasks) => {
  const alerts = [];
  
  // Check for applications waiting too long
  const oldApplications = applicationQueue.filter(app => {
    const daysSinceCreated = (new Date() - new Date(app.createdAt)) / (1000 * 60 * 60 * 24);
    return daysSinceCreated > 3;
  });

  if (oldApplications.length > 0) {
    alerts.push({
      type: 'warning',
      message: `${oldApplications.length} application(s) have been pending for more than 3 days`
    });
  }

  // Check for unassigned tasks
  if (unassignedTasks.length > 0) {
    alerts.push({
      type: 'info',
      message: `${unassignedTasks.length} task(s) need to be assigned`
    });
  }

  return alerts;
};

const generateManagerAlerts = (applications, commissions, pendingTasks) => {
  const alerts = [];
  
  // Check for applications needing approval
  if (applications.length > 0) {
    alerts.push({
      type: 'info',
      message: `${applications.length} application(s) awaiting your approval`
    });
  }

  // Check for commission approvals
  if (commissions.length > 0) {
    alerts.push({
      type: 'info',
      message: `${commissions.length} commission(s) awaiting approval`
    });
  }

  // Check for high task backlog
  if (pendingTasks > 20) {
    alerts.push({
      type: 'warning',
      message: `High task backlog: ${pendingTasks} pending tasks`
    });
  }

  return alerts;
};

const generateAdminAlerts = (usersNeedingApproval, applicationStats) => {
  const alerts = [];
  
  // Check for users needing approval
  if (usersNeedingApproval.length > 0) {
    alerts.push({
      type: 'info',
      message: `${usersNeedingApproval.length} user(s) awaiting approval`
    });
  }

  // Check for system activity trends (simplified)
  const recentStats = applicationStats.filter(stat => {
    const currentDate = new Date();
    return stat._id.year === currentDate.getFullYear() && 
           stat._id.month === currentDate.getMonth() + 1;
  });

  const totalThisMonth = recentStats.reduce((sum, stat) => sum + stat.count, 0);
  if (totalThisMonth > 100) {
    alerts.push({
      type: 'success',
      message: `High activity this month: ${totalThisMonth} applications`
    });
  }

  return alerts;
};

const getDashboardByRole = async (currentUser, req = null) => {
  const userRole = currentUser.role.name;

  switch (userRole) {
    case 'student':
      return await getStudentDashboard(currentUser, req);
    case 'agent':
      return await getAgentDashboard(currentUser, req);
    case 'operations':
      return await getOperationsDashboard(currentUser, req);
    case 'manager':
      return await getManagerDashboard(currentUser, req);
    case 'admin':
    case 'superadmin':
      return await getAdminDashboard(currentUser, req);
    default:
      throw createAuthorizationError('Invalid user role for dashboard access');
  }
};

module.exports = {
  getDashboardByRole,
  getStudentDashboard,
  getAgentDashboard,
  getOperationsDashboard,
  getManagerDashboard,
  getAdminDashboard
};