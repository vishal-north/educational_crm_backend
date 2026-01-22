const authService = require('../services/authService');
const { asyncHandler } = require('../middleware/errorHandler');

const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, role } = req.body;
  
  const user = await authService.registerUser({ firstName, lastName, email, password, role }, req);
  
  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: { user }
  });
});

const registerStudent = asyncHandler(async (req, res) => {
  const userData = { ...req.body, role: 'student' }; // Force role to student
  
  const user = await authService.registerUser(userData, req);
  
  res.status(201).json({
    success: true,
    message: 'Student registered successfully',
    data: { user }
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  
  const result = await authService.loginUser(email, password, req);
  
  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: result
  });
});

const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  
  const tokens = await authService.refreshToken(refreshToken);
  
  res.status(200).json({
    success: true,
    message: 'Tokens refreshed successfully',
    data: { tokens }
  });
});

const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const userId = req.user._id;
  
  await authService.logoutUser(userId, refreshToken, req);
  
  res.status(200).json({
    success: true,
    message: 'Logout successful'
  });
});

const getMe = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const user = await authService.getCurrentUser(userId);
  
  res.status(200).json({
    success: true,
    data: { user }
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  
  const result = await authService.forgotPassword(email, req);
  
  res.status(200).json(result);
});

const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;
  
  const result = await authService.resetPassword(email, otp, newPassword, req);
  
  res.status(200).json(result);
});

const verifyOTP = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  
  const result = await authService.verifyOTP(email, otp, req);
  
  res.status(200).json(result);
});

module.exports = {
  register,
  registerStudent,
  login,
  refresh,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  verifyOTP
};