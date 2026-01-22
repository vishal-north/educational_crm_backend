const reportService = require('../services/reportService');
const { createSuccessResponse } = require('../utils/responses');

const getAgentOverviewReport = async (req, res, next) => {
  try {
    const agentId = req.params.agentId;
    const { startDate, endDate } = req.query;

    const report = await reportService.getAgentOverviewReport(
      agentId,
      req.user,
      { startDate, endDate }
    );

    res.status(200).json(createSuccessResponse(
      'Agent overview report generated successfully',
      report
    ));
  } catch (error) {
    next(error);
  }
};

const getAgentStudentReport = async (req, res, next) => {
  try {
    const agentId = req.params.agentId;
    const { nationality, studyLevel } = req.query;

    const report = await reportService.getAgentStudentReport(
      agentId,
      req.user,
      { nationality, studyLevel }
    );

    res.status(200).json(createSuccessResponse(
      'Agent student report generated successfully',
      report
    ));
  } catch (error) {
    next(error);
  }
};

const getAgentRevenueReport = async (req, res, next) => {
  try {
    const agentId = req.params.agentId;
    const { startDate, endDate } = req.query;

    const report = await reportService.getAgentRevenueReport(
      agentId,
      req.user,
      { startDate, endDate }
    );

    res.status(200).json(createSuccessResponse(
      'Agent revenue report generated successfully',
      report
    ));
  } catch (error) {
    next(error);
  }
};

const getAgentPerformanceReport = async (req, res, next) => {
  try {
    const agentId = req.params.agentId;
    const { startDate, endDate } = req.query;

    const report = await reportService.getAgentPerformanceReport(
      agentId,
      req.user,
      { startDate, endDate }
    );

    res.status(200).json(createSuccessResponse(
      'Agent performance report generated successfully',
      report
    ));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAgentOverviewReport,
  getAgentStudentReport,
  getAgentRevenueReport,
  getAgentPerformanceReport
};


/**
 * OPERATIONS REPORT CONTROLLERS
 */

const getOperationsSystemReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const report = await reportService.getOperationsSystemReport(
      req.user,
      { startDate, endDate }
    );

    res.status(200).json(createSuccessResponse(
      'System overview report generated successfully',
      report
    ));
  } catch (error) {
    next(error);
  }
};

const getOperationsApplicationsReport = async (req, res, next) => {
  try {
    const { status, agent, startDate, endDate } = req.query;

    const report = await reportService.getOperationsApplicationsReport(
      req.user,
      { status, agent },
      { startDate, endDate }
    );

    res.status(200).json(createSuccessResponse(
      'Applications report generated successfully',
      report
    ));
  } catch (error) {
    next(error);
  }
};

const getOperationsDocumentReport = async (req, res, next) => {
  try {
    const report = await reportService.getOperationsDocumentReport(req.user);

    res.status(200).json(createSuccessResponse(
      'Document verification report generated successfully',
      report
    ));
  } catch (error) {
    next(error);
  }
};

const getOperationsAgentComparisonReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const report = await reportService.getOperationsAgentComparisonReport(
      req.user,
      { startDate, endDate }
    );

    res.status(200).json(createSuccessResponse(
      'Agent comparison report generated successfully',
      report
    ));
  } catch (error) {
    next(error);
  }
};

const getOperationsRevenueReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const report = await reportService.getOperationsRevenueReport(
      req.user,
      { startDate, endDate }
    );

    res.status(200).json(createSuccessResponse(
      'Revenue report generated successfully',
      report
    ));
  } catch (error) {
    next(error);
  }
};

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
