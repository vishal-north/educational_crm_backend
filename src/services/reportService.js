const User = require('../models/User');
const Application = require('../models/Application');
const Commission = require('../models/Commission');
const AuditLog = require('../models/AuditLog');
const { createNotFoundError, createAuthorizationError } = require('../utils/errors');

/**
 * Get Overview Report for Agent
 * Includes: total students, applications, commissions, recent activity
 */
const getAgentOverviewReport = async (agentId, currentUser, dateRange = {}) => {
  const userRole = currentUser.role.name;

  // Authorization: agents can only see their own reports, operations+ can see any
  if (userRole === 'agent' && currentUser._id.toString() !== agentId) {
    throw createAuthorizationError('Agents can only view their own reports');
  }

  // Verify agent exists
  const agent = await User.findById(agentId).populate('role', 'name');
  if (!agent || agent.role.name !== 'agent') {
    throw createNotFoundError('Agent not found');
  }

  // Build date filter
  const dateFilter = {};
  if (dateRange.startDate) {
    dateFilter.$gte = new Date(dateRange.startDate);
  }
  if (dateRange.endDate) {
    dateFilter.$lte = new Date(dateRange.endDate);
  }

  // Get students created by this agent (from audit logs)
  const studentCreationLogs = await AuditLog.find({
    user: agentId,
    action: 'USER_CREATED',
    'details.createdUserRole': 'student',
    ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
  });

  const studentIds = studentCreationLogs.map(log => log.details.createdUserId);
  const totalStudents = studentIds.length;

  // Get applications
  const applicationQuery = {
    agent: agentId,
    ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
  };

  const applications = await Application.find(applicationQuery);
  const totalApplications = applications.length;
  const approvedApplications = applications.filter(app => app.status === 'approved').length;
  const pendingApplications = applications.filter(app => app.status === 'pending').length;
  const rejectedApplications = applications.filter(app => app.status === 'rejected').length;

  // Get commissions
  const commissionQuery = {
    agent: agentId,
    ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
  };

  const commissions = await Commission.find(commissionQuery).populate('approvedBy', 'name email');
  const totalCommissions = commissions.reduce((sum, comm) => sum + comm.amount, 0);
  const paidCommissions = commissions
    .filter(comm => comm.status === 'paid')
    .reduce((sum, comm) => sum + comm.amount, 0);
  const pendingCommissions = commissions
    .filter(comm => comm.status === 'pending')
    .reduce((sum, comm) => sum + comm.amount, 0);
  const approvedCommissions = commissions.filter(comm => comm.isApproved).length;
  const unapprovedCommissions = commissions.filter(comm => !comm.isApproved).length;

  // Calculate success rate
  const successRate = totalApplications > 0 
    ? ((approvedApplications / totalApplications) * 100).toFixed(2) 
    : 0;

  return {
    agentId,
    agentName: agent.name,
    agentEmail: agent.email,
    reportPeriod: {
      startDate: dateRange.startDate || 'All time',
      endDate: dateRange.endDate || 'Present'
    },
    summary: {
      totalStudents,
      totalApplications,
      approvedApplications,
      pendingApplications,
      rejectedApplications,
      successRate: `${successRate}%`
    },
    revenue: {
      totalCommissions,
      paidCommissions,
      pendingCommissions,
      approvedCommissions,
      unapprovedCommissions,
      currency: 'USD'
    },
    generatedAt: new Date()
  };
};

/**
 * Get Student Report for Agent
 * Detailed list of all students with their application status
 */
const getAgentStudentReport = async (agentId, currentUser, filters = {}) => {
  const userRole = currentUser.role.name;

  // Authorization
  if (userRole === 'agent' && currentUser._id.toString() !== agentId) {
    throw createAuthorizationError('Agents can only view their own reports');
  }

  // Verify agent exists
  const agent = await User.findById(agentId).populate('role', 'name');
  if (!agent || agent.role.name !== 'agent') {
    throw createNotFoundError('Agent not found');
  }

  // Get students created by this agent
  const studentCreationLogs = await AuditLog.find({
    user: agentId,
    action: 'USER_CREATED',
    'details.createdUserRole': 'student'
  });

  const studentIds = studentCreationLogs.map(log => log.details.createdUserId);

  // Build student query
  const studentQuery = { _id: { $in: studentIds } };
  
  // Apply filters
  if (filters.nationality) {
    studentQuery['profile.nationality'] = filters.nationality;
  }
  if (filters.studyLevel) {
    studentQuery['profile.studyPreferences.studyLevel'] = filters.studyLevel;
  }

  // Get students with their details
  const students = await User.find(studentQuery)
    .select('name email profile.phone profile.nationality profile.studyPreferences profile.documentStatus createdAt')
    .lean();

  // Get applications for these students
  const applications = await Application.find({
    student: { $in: studentIds },
    agent: agentId
  })
    .populate('course', 'name')
    .populate({
      path: 'course',
      populate: {
        path: 'university',
        select: 'name country'
      }
    })
    .lean();

  // Combine student data with applications
  const studentReport = students.map(student => {
    const studentApplications = applications.filter(
      app => app.student.toString() === student._id.toString()
    );

    // Calculate document completion
    const docStatus = student.profile?.documentStatus || {};
    const documentTypes = ['passport', 'academicTranscript', 'englishCertificate', 'recommendationLetter', 'personalStatement'];
    const uploadedDocs = documentTypes.filter(type => docStatus[type]?.uploaded).length;
    const verifiedDocs = documentTypes.filter(type => docStatus[type]?.isVerified).length;

    return {
      studentId: student._id,
      name: student.name,
      email: student.email,
      phone: student.profile?.phone,
      nationality: student.profile?.nationality,
      studyLevel: student.profile?.studyPreferences?.studyLevel,
      registeredDate: student.createdAt,
      documents: {
        uploaded: uploadedDocs,
        verified: verifiedDocs,
        total: documentTypes.length,
        completionRate: `${((uploadedDocs / documentTypes.length) * 100).toFixed(0)}%`
      },
      applications: studentApplications.map(app => ({
        applicationId: app._id,
        courseName: app.course?.name,
        universityName: app.course?.university?.name,
        country: app.course?.university?.country,
        status: app.status,
        appliedDate: app.createdAt
      })),
      totalApplications: studentApplications.length,
      approvedApplications: studentApplications.filter(app => app.status === 'approved').length
    };
  });

  return {
    agentId,
    agentName: agent.name,
    totalStudents: studentReport.length,
    students: studentReport,
    generatedAt: new Date()
  };
};

/**
 * Get Revenue Report for Agent
 * Detailed commission breakdown
 */
const getAgentRevenueReport = async (agentId, currentUser, dateRange = {}) => {
  const userRole = currentUser.role.name;

  // Authorization
  if (userRole === 'agent' && currentUser._id.toString() !== agentId) {
    throw createAuthorizationError('Agents can only view their own reports');
  }

  // Verify agent exists
  const agent = await User.findById(agentId).populate('role', 'name');
  if (!agent || agent.role.name !== 'agent') {
    throw createNotFoundError('Agent not found');
  }

  // Build date filter
  const dateFilter = {};
  if (dateRange.startDate) {
    dateFilter.$gte = new Date(dateRange.startDate);
  }
  if (dateRange.endDate) {
    dateFilter.$lte = new Date(dateRange.endDate);
  }

  // Get commissions with application details
  const commissionQuery = {
    agent: agentId,
    ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
  };

  const commissions = await Commission.find(commissionQuery)
    .populate('approvedBy', 'name email')
    .populate({
      path: 'application',
      populate: [
        { path: 'student', select: 'name email' },
        {
          path: 'course',
          select: 'name fees',
          populate: {
            path: 'university',
            select: 'name country'
          }
        }
      ]
    })
    .sort({ createdAt: -1 })
    .lean();

  // Calculate totals
  const totalEarned = commissions.reduce((sum, comm) => sum + comm.amount, 0);
  const paidAmount = commissions
    .filter(comm => comm.status === 'paid')
    .reduce((sum, comm) => sum + comm.amount, 0);
  const pendingAmount = commissions
    .filter(comm => comm.status === 'pending')
    .reduce((sum, comm) => sum + comm.amount, 0);
  const approvedCount = commissions.filter(comm => comm.isApproved).length;
  const unapprovedCount = commissions.filter(comm => !comm.isApproved).length;

  // Group by month
  const monthlyBreakdown = {};
  commissions.forEach(comm => {
    const month = new Date(comm.createdAt).toISOString().slice(0, 7); // YYYY-MM
    if (!monthlyBreakdown[month]) {
      monthlyBreakdown[month] = {
        month,
        totalCommissions: 0,
        paidCommissions: 0,
        pendingCommissions: 0,
        count: 0
      };
    }
    monthlyBreakdown[month].totalCommissions += comm.amount;
    if (comm.status === 'paid') {
      monthlyBreakdown[month].paidCommissions += comm.amount;
    } else {
      monthlyBreakdown[month].pendingCommissions += comm.amount;
    }
    monthlyBreakdown[month].count++;
  });

  // Detailed commission list
  const commissionDetails = commissions.map(comm => ({
    commissionId: comm._id,
    amount: comm.amount,
    status: comm.status,
    isApproved: comm.isApproved,
    approvedBy: comm.approvedBy ? { name: comm.approvedBy.name, email: comm.approvedBy.email } : null,
    approvedAt: comm.approvedAt,
    studentName: comm.application?.student?.name,
    courseName: comm.application?.course?.name,
    universityName: comm.application?.course?.university?.name,
    country: comm.application?.course?.university?.country,
    courseFees: comm.application?.course?.fees,
    earnedDate: comm.createdAt,
    paidDate: comm.status === 'paid' ? comm.updatedAt : null
  }));

  return {
    agentId,
    agentName: agent.name,
    reportPeriod: {
      startDate: dateRange.startDate || 'All time',
      endDate: dateRange.endDate || 'Present'
    },
    summary: {
      totalEarned,
      paidAmount,
      pendingAmount,
      totalCommissions: commissions.length,
      paidCommissions: commissions.filter(c => c.status === 'paid').length,
      pendingCommissions: commissions.filter(c => c.status === 'pending').length,
      approvedCommissions: approvedCount,
      unapprovedCommissions: unapprovedCount,
      currency: 'USD'
    },
    monthlyBreakdown: Object.values(monthlyBreakdown).sort((a, b) => b.month.localeCompare(a.month)),
    commissions: commissionDetails,
    generatedAt: new Date()
  };
};

/**
 * Get Performance Report for Agent
 * Application success rates, conversion metrics, trends
 */
const getAgentPerformanceReport = async (agentId, currentUser, dateRange = {}) => {
  const userRole = currentUser.role.name;

  // Authorization
  if (userRole === 'agent' && currentUser._id.toString() !== agentId) {
    throw createAuthorizationError('Agents can only view their own reports');
  }

  // Verify agent exists
  const agent = await User.findById(agentId).populate('role', 'name');
  if (!agent || agent.role.name !== 'agent') {
    throw createNotFoundError('Agent not found');
  }

  // Build date filter
  const dateFilter = {};
  if (dateRange.startDate) {
    dateFilter.$gte = new Date(dateRange.startDate);
  }
  if (dateRange.endDate) {
    dateFilter.$lte = new Date(dateRange.endDate);
  }

  // Get applications
  const applicationQuery = {
    agent: agentId,
    ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
  };

  const applications = await Application.find(applicationQuery)
    .populate({
      path: 'course',
      populate: {
        path: 'university',
        select: 'name country'
      }
    })
    .lean();

  // Calculate metrics
  const totalApplications = applications.length;
  const approvedApplications = applications.filter(app => app.status === 'approved').length;
  const rejectedApplications = applications.filter(app => app.status === 'rejected').length;
  const pendingApplications = applications.filter(app => app.status === 'pending').length;
  const inProgressApplications = applications.filter(app => app.status === 'in_progress').length;

  const successRate = totalApplications > 0 
    ? ((approvedApplications / totalApplications) * 100).toFixed(2) 
    : 0;
  const rejectionRate = totalApplications > 0 
    ? ((rejectedApplications / totalApplications) * 100).toFixed(2) 
    : 0;

  // Group by university
  const universityPerformance = {};
  applications.forEach(app => {
    const universityName = app.course?.university?.name || 'Unknown';
    if (!universityPerformance[universityName]) {
      universityPerformance[universityName] = {
        universityName,
        country: app.course?.university?.country,
        totalApplications: 0,
        approved: 0,
        rejected: 0,
        pending: 0
      };
    }
    universityPerformance[universityName].totalApplications++;
    if (app.status === 'approved') universityPerformance[universityName].approved++;
    if (app.status === 'rejected') universityPerformance[universityName].rejected++;
    if (app.status === 'pending') universityPerformance[universityName].pending++;
  });

  // Calculate success rate for each university
  Object.values(universityPerformance).forEach(uni => {
    uni.successRate = uni.totalApplications > 0 
      ? `${((uni.approved / uni.totalApplications) * 100).toFixed(2)}%` 
      : '0%';
  });

  // Group by country
  const countryPerformance = {};
  applications.forEach(app => {
    const country = app.course?.university?.country || 'Unknown';
    if (!countryPerformance[country]) {
      countryPerformance[country] = {
        country,
        totalApplications: 0,
        approved: 0,
        rejected: 0
      };
    }
    countryPerformance[country].totalApplications++;
    if (app.status === 'approved') countryPerformance[country].approved++;
    if (app.status === 'rejected') countryPerformance[country].rejected++;
  });

  // Calculate success rate for each country
  Object.values(countryPerformance).forEach(country => {
    country.successRate = country.totalApplications > 0 
      ? `${((country.approved / country.totalApplications) * 100).toFixed(2)}%` 
      : '0%';
  });

  // Monthly trend
  const monthlyTrend = {};
  applications.forEach(app => {
    const month = new Date(app.createdAt).toISOString().slice(0, 7); // YYYY-MM
    if (!monthlyTrend[month]) {
      monthlyTrend[month] = {
        month,
        totalApplications: 0,
        approved: 0,
        rejected: 0,
        pending: 0
      };
    }
    monthlyTrend[month].totalApplications++;
    if (app.status === 'approved') monthlyTrend[month].approved++;
    if (app.status === 'rejected') monthlyTrend[month].rejected++;
    if (app.status === 'pending') monthlyTrend[month].pending++;
  });

  // Calculate success rate for each month
  Object.values(monthlyTrend).forEach(month => {
    month.successRate = month.totalApplications > 0 
      ? `${((month.approved / month.totalApplications) * 100).toFixed(2)}%` 
      : '0%';
  });

  return {
    agentId,
    agentName: agent.name,
    reportPeriod: {
      startDate: dateRange.startDate || 'All time',
      endDate: dateRange.endDate || 'Present'
    },
    overallPerformance: {
      totalApplications,
      approvedApplications,
      rejectedApplications,
      pendingApplications,
      inProgressApplications,
      successRate: `${successRate}%`,
      rejectionRate: `${rejectionRate}%`
    },
    universityPerformance: Object.values(universityPerformance)
      .sort((a, b) => b.totalApplications - a.totalApplications),
    countryPerformance: Object.values(countryPerformance)
      .sort((a, b) => b.totalApplications - a.totalApplications),
    monthlyTrend: Object.values(monthlyTrend)
      .sort((a, b) => b.month.localeCompare(a.month)),
    generatedAt: new Date()
  };
};

module.exports = {
  getAgentOverviewReport,
  getAgentStudentReport,
  getAgentRevenueReport,
  getAgentPerformanceReport
};


/**
 * OPERATIONS REPORTS
 */

/**
 * Get System Overview Report for Operations
 * Overall system statistics and health metrics
 */
const getOperationsSystemReport = async (currentUser, dateRange = {}) => {
  const userRole = currentUser.role.name;

  // Only operations+ can access
  if (!['operations', 'manager', 'admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only operations staff and above can view system reports');
  }

  // Build date filter
  const dateFilter = {};
  if (dateRange.startDate) {
    dateFilter.$gte = new Date(dateRange.startDate);
  }
  if (dateRange.endDate) {
    dateFilter.$lte = new Date(dateRange.endDate);
  }

  // Get user statistics
  const totalUsers = await User.countDocuments();
  const totalStudents = await User.countDocuments({ role: await getRoleId('student') });
  const totalAgents = await User.countDocuments({ role: await getRoleId('agent') });
  const activeUsers = await User.countDocuments({ isActive: true });

  // Get application statistics
  const applicationQuery = Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {};
  const totalApplications = await Application.countDocuments(applicationQuery);
  const approvedApplications = await Application.countDocuments({ ...applicationQuery, status: 'approved' });
  const pendingApplications = await Application.countDocuments({ ...applicationQuery, status: 'pending' });
  const rejectedApplications = await Application.countDocuments({ ...applicationQuery, status: 'rejected' });
  const inProgressApplications = await Application.countDocuments({ ...applicationQuery, status: 'in_progress' });

  // Get commission statistics
  const commissionQuery = Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {};
  const commissions = await Commission.find(commissionQuery);
  const totalRevenue = commissions.reduce((sum, comm) => sum + comm.amount, 0);
  const paidRevenue = commissions.filter(c => c.status === 'paid').reduce((sum, comm) => sum + comm.amount, 0);
  const pendingRevenue = commissions.filter(c => c.status === 'pending').reduce((sum, comm) => sum + comm.amount, 0);

  // Get document statistics
  const students = await User.find({ role: await getRoleId('student') }).select('profile.documentStatus');
  let totalDocumentsUploaded = 0;
  let totalDocumentsVerified = 0;
  const documentTypes = ['passport', 'academicTranscript', 'englishCertificate', 'recommendationLetter', 'personalStatement'];
  
  students.forEach(student => {
    const docStatus = student.profile?.documentStatus || {};
    documentTypes.forEach(type => {
      if (docStatus[type]?.uploaded) totalDocumentsUploaded++;
      if (docStatus[type]?.isVerified) totalDocumentsVerified++;
    });
  });

  const pendingVerification = totalDocumentsUploaded - totalDocumentsVerified;

  return {
    reportType: 'System Overview',
    reportPeriod: {
      startDate: dateRange.startDate || 'All time',
      endDate: dateRange.endDate || 'Present'
    },
    users: {
      total: totalUsers,
      students: totalStudents,
      agents: totalAgents,
      active: activeUsers
    },
    applications: {
      total: totalApplications,
      approved: approvedApplications,
      pending: pendingApplications,
      rejected: rejectedApplications,
      inProgress: inProgressApplications,
      successRate: totalApplications > 0 ? `${((approvedApplications / totalApplications) * 100).toFixed(2)}%` : '0%'
    },
    revenue: {
      total: totalRevenue,
      paid: paidRevenue,
      pending: pendingRevenue,
      currency: 'USD'
    },
    documents: {
      uploaded: totalDocumentsUploaded,
      verified: totalDocumentsVerified,
      pendingVerification,
      verificationRate: totalDocumentsUploaded > 0 ? `${((totalDocumentsVerified / totalDocumentsUploaded) * 100).toFixed(2)}%` : '0%'
    },
    generatedAt: new Date(),
    generatedBy: {
      userId: currentUser._id,
      name: currentUser.name,
      role: userRole
    }
  };
};

/**
 * Get Applications Report for Operations
 * Detailed view of all applications across the system
 */
const getOperationsApplicationsReport = async (currentUser, filters = {}, dateRange = {}) => {
  const userRole = currentUser.role.name;

  if (!['operations', 'manager', 'admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only operations staff and above can view applications report');
  }

  // Build query
  const query = {};
  
  if (filters.status) {
    query.status = filters.status;
  }
  if (filters.agent) {
    query.agent = filters.agent;
  }
  
  if (dateRange.startDate || dateRange.endDate) {
    query.createdAt = {};
    if (dateRange.startDate) query.createdAt.$gte = new Date(dateRange.startDate);
    if (dateRange.endDate) query.createdAt.$lte = new Date(dateRange.endDate);
  }

  const applications = await Application.find(query)
    .populate('student', 'name email profile.nationality')
    .populate('agent', 'name email')
    .populate({
      path: 'course',
      select: 'name level fees',
      populate: {
        path: 'university',
        select: 'name country'
      }
    })
    .sort({ createdAt: -1 })
    .lean();

  // Group by status
  const byStatus = {
    approved: applications.filter(app => app.status === 'approved').length,
    pending: applications.filter(app => app.status === 'pending').length,
    rejected: applications.filter(app => app.status === 'rejected').length,
    inProgress: applications.filter(app => app.status === 'in_progress').length
  };

  // Group by country
  const byCountry = {};
  applications.forEach(app => {
    const country = app.course?.university?.country || 'Unknown';
    byCountry[country] = (byCountry[country] || 0) + 1;
  });

  // Group by agent
  const byAgent = {};
  applications.forEach(app => {
    const agentName = app.agent?.name || 'No Agent';
    if (!byAgent[agentName]) {
      byAgent[agentName] = {
        agentName,
        agentEmail: app.agent?.email,
        total: 0,
        approved: 0,
        pending: 0,
        rejected: 0
      };
    }
    byAgent[agentName].total++;
    if (app.status === 'approved') byAgent[agentName].approved++;
    if (app.status === 'pending') byAgent[agentName].pending++;
    if (app.status === 'rejected') byAgent[agentName].rejected++;
  });

  return {
    reportType: 'Applications Report',
    reportPeriod: {
      startDate: dateRange.startDate || 'All time',
      endDate: dateRange.endDate || 'Present'
    },
    filters: filters,
    summary: {
      totalApplications: applications.length,
      byStatus,
      topCountries: Object.entries(byCountry)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([country, count]) => ({ country, count }))
    },
    agentBreakdown: Object.values(byAgent).sort((a, b) => b.total - a.total),
    applications: applications.map(app => ({
      applicationId: app._id,
      studentName: app.student?.name,
      studentEmail: app.student?.email,
      nationality: app.student?.profile?.nationality,
      agentName: app.agent?.name,
      courseName: app.course?.name,
      universityName: app.course?.university?.name,
      country: app.course?.university?.country,
      status: app.status,
      appliedDate: app.createdAt,
      lastUpdated: app.updatedAt
    })),
    generatedAt: new Date(),
    generatedBy: {
      userId: currentUser._id,
      name: currentUser.name,
      role: userRole
    }
  };
};

/**
 * Get Document Verification Report for Operations
 * Track document verification workload and status
 */
const getOperationsDocumentReport = async (currentUser, filters = {}) => {
  const userRole = currentUser.role.name;

  if (!['operations', 'manager', 'admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only operations staff and above can view document report');
  }

  const documentTypes = ['passport', 'academicTranscript', 'englishCertificate', 'recommendationLetter', 'personalStatement'];
  
  // Get all students
  const students = await User.find({ role: await getRoleId('student') })
    .select('name email profile.documentStatus createdAt')
    .lean();

  const documentStats = {
    passport: { uploaded: 0, verified: 0, pending: 0 },
    academicTranscript: { uploaded: 0, verified: 0, pending: 0 },
    englishCertificate: { uploaded: 0, verified: 0, pending: 0 },
    recommendationLetter: { uploaded: 0, verified: 0, pending: 0 },
    personalStatement: { uploaded: 0, verified: 0, pending: 0 }
  };

  const studentsWithPendingDocs = [];

  students.forEach(student => {
    const docStatus = student.profile?.documentStatus || {};
    let hasPending = false;
    const pendingDocs = [];

    documentTypes.forEach(type => {
      if (docStatus[type]?.uploaded) {
        documentStats[type].uploaded++;
        if (docStatus[type].isVerified) {
          documentStats[type].verified++;
        } else {
          documentStats[type].pending++;
          hasPending = true;
          pendingDocs.push(type);
        }
      }
    });

    if (hasPending) {
      studentsWithPendingDocs.push({
        studentId: student._id,
        studentName: student.name,
        studentEmail: student.email,
        registeredDate: student.createdAt,
        pendingDocuments: pendingDocs,
        pendingCount: pendingDocs.length
      });
    }
  });

  // Calculate totals
  let totalUploaded = 0;
  let totalVerified = 0;
  let totalPending = 0;

  Object.values(documentStats).forEach(stat => {
    totalUploaded += stat.uploaded;
    totalVerified += stat.verified;
    totalPending += stat.pending;
  });

  return {
    reportType: 'Document Verification Report',
    summary: {
      totalDocumentsUploaded: totalUploaded,
      totalDocumentsVerified: totalVerified,
      totalPendingVerification: totalPending,
      verificationRate: totalUploaded > 0 ? `${((totalVerified / totalUploaded) * 100).toFixed(2)}%` : '0%',
      studentsWithPendingDocs: studentsWithPendingDocs.length
    },
    documentTypeBreakdown: documentStats,
    studentsWithPendingDocuments: studentsWithPendingDocs.sort((a, b) => b.pendingCount - a.pendingCount),
    generatedAt: new Date(),
    generatedBy: {
      userId: currentUser._id,
      name: currentUser.name,
      role: userRole
    }
  };
};

/**
 * Get Agent Performance Comparison Report for Operations
 * Compare performance across all agents
 */
const getOperationsAgentComparisonReport = async (currentUser, dateRange = {}) => {
  const userRole = currentUser.role.name;

  if (!['operations', 'manager', 'admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only operations staff and above can view agent comparison report');
  }

  // Build date filter
  const dateFilter = {};
  if (dateRange.startDate) {
    dateFilter.$gte = new Date(dateRange.startDate);
  }
  if (dateRange.endDate) {
    dateFilter.$lte = new Date(dateRange.endDate);
  }

  // Get all agents
  const agents = await User.find({ role: await getRoleId('agent') })
    .select('name email isActive createdAt')
    .lean();

  const agentPerformance = [];

  for (const agent of agents) {
    // Get students created by agent
    const studentLogs = await AuditLog.find({
      user: agent._id,
      action: 'USER_CREATED',
      'details.createdUserRole': 'student',
      ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
    });

    const totalStudents = studentLogs.length;

    // Get applications
    const applicationQuery = {
      agent: agent._id,
      ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
    };

    const applications = await Application.find(applicationQuery);
    const totalApplications = applications.length;
    const approvedApplications = applications.filter(app => app.status === 'approved').length;
    const rejectedApplications = applications.filter(app => app.status === 'rejected').length;

    // Get commissions
    const commissionQuery = {
      agent: agent._id,
      ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
    };

    const commissions = await Commission.find(commissionQuery);
    const totalEarnings = commissions.reduce((sum, comm) => sum + comm.amount, 0);
    const paidEarnings = commissions.filter(c => c.status === 'paid').reduce((sum, comm) => sum + comm.amount, 0);

    const successRate = totalApplications > 0 
      ? ((approvedApplications / totalApplications) * 100).toFixed(2) 
      : 0;

    agentPerformance.push({
      agentId: agent._id,
      agentName: agent.name,
      agentEmail: agent.email,
      isActive: agent.isActive,
      joinedDate: agent.createdAt,
      students: totalStudents,
      applications: {
        total: totalApplications,
        approved: approvedApplications,
        rejected: rejectedApplications,
        successRate: `${successRate}%`
      },
      revenue: {
        total: totalEarnings,
        paid: paidEarnings,
        pending: totalEarnings - paidEarnings
      }
    });
  }

  // Sort by total applications
  agentPerformance.sort((a, b) => b.applications.total - a.applications.total);

  // Calculate system averages
  const totalApps = agentPerformance.reduce((sum, agent) => sum + agent.applications.total, 0);
  const totalApproved = agentPerformance.reduce((sum, agent) => sum + agent.applications.approved, 0);
  const avgSuccessRate = totalApps > 0 ? ((totalApproved / totalApps) * 100).toFixed(2) : 0;

  return {
    reportType: 'Agent Performance Comparison',
    reportPeriod: {
      startDate: dateRange.startDate || 'All time',
      endDate: dateRange.endDate || 'Present'
    },
    summary: {
      totalAgents: agents.length,
      activeAgents: agents.filter(a => a.isActive).length,
      averageSuccessRate: `${avgSuccessRate}%`,
      totalApplications: totalApps,
      totalRevenue: agentPerformance.reduce((sum, agent) => sum + agent.revenue.total, 0)
    },
    agents: agentPerformance,
    generatedAt: new Date(),
    generatedBy: {
      userId: currentUser._id,
      name: currentUser.name,
      role: userRole
    }
  };
};

/**
 * Get Revenue Report for Operations
 * System-wide revenue and commission tracking
 */
const getOperationsRevenueReport = async (currentUser, dateRange = {}) => {
  const userRole = currentUser.role.name;

  if (!['operations', 'manager', 'admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only operations staff and above can view revenue report');
  }

  // Build date filter
  const dateFilter = {};
  if (dateRange.startDate) {
    dateFilter.$gte = new Date(dateRange.startDate);
  }
  if (dateRange.endDate) {
    dateFilter.$lte = new Date(dateRange.endDate);
  }

  // Get all commissions
  const commissionQuery = Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {};
  const commissions = await Commission.find(commissionQuery)
    .populate('agent', 'name email')
    .populate('approvedBy', 'name email')
    .populate({
      path: 'application',
      populate: [
        { path: 'student', select: 'name' },
        {
          path: 'course',
          select: 'name fees',
          populate: { path: 'university', select: 'name country' }
        }
      ]
    })
    .sort({ createdAt: -1 })
    .lean();

  const totalRevenue = commissions.reduce((sum, comm) => sum + comm.amount, 0);
  const paidRevenue = commissions.filter(c => c.status === 'paid').reduce((sum, comm) => sum + comm.amount, 0);
  const pendingRevenue = commissions.filter(c => c.status === 'pending').reduce((sum, comm) => sum + comm.amount, 0);
  const approvedCount = commissions.filter(c => c.isApproved).length;
  const unapprovedCount = commissions.filter(c => !c.isApproved).length;

  // Monthly breakdown
  const monthlyRevenue = {};
  commissions.forEach(comm => {
    const month = new Date(comm.createdAt).toISOString().slice(0, 7);
    if (!monthlyRevenue[month]) {
      monthlyRevenue[month] = {
        month,
        total: 0,
        paid: 0,
        pending: 0,
        count: 0
      };
    }
    monthlyRevenue[month].total += comm.amount;
    if (comm.status === 'paid') {
      monthlyRevenue[month].paid += comm.amount;
    } else {
      monthlyRevenue[month].pending += comm.amount;
    }
    monthlyRevenue[month].count++;
  });

  // By agent
  const byAgent = {};
  commissions.forEach(comm => {
    const agentName = comm.agent?.name || 'Unknown';
    if (!byAgent[agentName]) {
      byAgent[agentName] = {
        agentName,
        agentEmail: comm.agent?.email,
        total: 0,
        paid: 0,
        pending: 0,
        count: 0
      };
    }
    byAgent[agentName].total += comm.amount;
    if (comm.status === 'paid') {
      byAgent[agentName].paid += comm.amount;
    } else {
      byAgent[agentName].pending += comm.amount;
    }
    byAgent[agentName].count++;
  });

  return {
    reportType: 'Revenue Report',
    reportPeriod: {
      startDate: dateRange.startDate || 'All time',
      endDate: dateRange.endDate || 'Present'
    },
    summary: {
      totalRevenue,
      paidRevenue,
      pendingRevenue,
      totalCommissions: commissions.length,
      paidCommissions: commissions.filter(c => c.status === 'paid').length,
      pendingCommissions: commissions.filter(c => c.status === 'pending').length,
      approvedCommissions: approvedCount,
      unapprovedCommissions: unapprovedCount,
      currency: 'USD'
    },
    monthlyBreakdown: Object.values(monthlyRevenue).sort((a, b) => b.month.localeCompare(a.month)),
    agentBreakdown: Object.values(byAgent).sort((a, b) => b.total - a.total),
    recentCommissions: commissions.slice(0, 50).map(comm => ({
      commissionId: comm._id,
      amount: comm.amount,
      status: comm.status,
      isApproved: comm.isApproved,
      approvedBy: comm.approvedBy ? { name: comm.approvedBy.name, email: comm.approvedBy.email } : null,
      approvedAt: comm.approvedAt,
      agentName: comm.agent?.name,
      studentName: comm.application?.student?.name,
      courseName: comm.application?.course?.name,
      universityName: comm.application?.course?.university?.name,
      createdDate: comm.createdAt
    })),
    generatedAt: new Date(),
    generatedBy: {
      userId: currentUser._id,
      name: currentUser.name,
      role: userRole
    }
  };
};

// Helper function to get role ID by name
async function getRoleId(roleName) {
  const Role = require('../models/Role');
  const role = await Role.findOne({ name: roleName });
  return role ? role._id : null;
}

module.exports = {
  getAgentOverviewReport,
  getAgentStudentReport,
  getAgentRevenueReport,
  getAgentPerformanceReport,
  getOperationsSystemReport,
  getOperationsApplicationsReport,
  getOperationsDocumentReport,
  getOperationsAgentComparisonReport,
  getOperationsRevenueReport
};
