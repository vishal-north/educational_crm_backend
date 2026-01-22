const userService = require('../services/userService');
const { asyncHandler } = require('../middleware/errorHandler');

const getAllUsers = asyncHandler(async (req, res) => {
  const filters = {
    role: req.query.role,
    isActive: req.query.isActive,
    isApproved: req.query.isApproved,
    search: req.query.search
  };

  const pagination = req.pagination || { page: 1, limit: 10 };

  const result = await userService.getAllUsers(filters, pagination, req.user, req);

  res.status(200).json({
    success: true,
    data: result
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await userService.getUserById(id, req.user, req);

  res.status(200).json({
    success: true,
    data: { user }
  });
});

const getDocumentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const documentStatus = await userService.getDocumentStatus(id, req.user, req);

  res.status(200).json({
    success: true,
    data: { documentStatus }
  });
});

const createUser = asyncHandler(async (req, res) => {
  const userData = req.body;
  const user = await userService.createUser(userData, req.user, req);

  res.status(201).json({
    success: true,
    message: 'User created successfully',
    data: { user }
  });
});

const createStudent = asyncHandler(async (req, res) => {
  const userData = { ...req.body, role: 'student' }; // Force role to student
  const user = await userService.createStudentByAgent(userData, req.user, req);

  res.status(201).json({
    success: true,
    message: 'Student created successfully by agent',
    data: { user }
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updateData = req.body;
  
  const user = await userService.updateUser(id, updateData, req.user, req);

  res.status(200).json({
    success: true,
    message: 'User updated successfully',
    data: { user }
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await userService.deleteUser(id, req.user, req);

  res.status(200).json({
    success: true,
    message: result.message
  });
});

const approveUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await userService.approveUser(id, req.user, req);

  res.status(200).json({
    success: true,
    message: 'User approved successfully',
    data: { user }
  });
});

const getStudentsByAgent = asyncHandler(async (req, res) => {
  const agentId = req.params.agentId;
  const filters = {
    isActive: req.query.isActive !== undefined ? req.query.isActive === 'true' : undefined,
    search: req.query.search
  };
  const pagination = {
    page: parseInt(req.query.page) || 1,
    limit: parseInt(req.query.limit) || 10
  };

  const result = await userService.getStudentsByAgent(agentId, filters, pagination, req.user, req);

  res.status(200).json({
    success: true,
    message: 'Students retrieved successfully',
    data: result
  });
});

module.exports = {
  getAllUsers,
  getUserById,
  getDocumentStatus,
  createUser,
  createStudent,
  updateUser,
  deleteUser,
  getStudentsByAgent,
  approveUser
};