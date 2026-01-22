# OTP-Based Password Reset Testing Guide

## Quick Test Commands

### 1. Request OTP
```bash
curl -X POST http://localhost:5000/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"operations@example.com"}'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "If an account with that email exists, an OTP has been sent to your email.",
  "otp": "123456"
}
```

**Terminal Output:**
```
=================================
🔐 PASSWORD RESET OTP
=================================
Email: operations@example.com
OTP: 123456
Expires: 1/19/2026, 3:45:30 PM
=================================
```

### 2. Verify OTP (Optional)
```bash
curl -X POST http://localhost:5000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"operations@example.com","otp":"123456"}'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "OTP verified successfully. You can now reset your password."
}
```

### 3. Reset Password
```bash
curl -X POST http://localhost:5000/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{"email":"operations@example.com","otp":"123456","newPassword":"NewPassword123!"}'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Password has been reset successfully. Please log in with your new password."
}
```

### 4. Test Login with New Password
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"operations@example.com","password":"NewPassword123!"}'
```

## Test Scenarios

### Valid Test Cases
1. ✅ Request OTP with existing email
2. ✅ Verify valid OTP
3. ✅ Reset password with valid OTP
4. ✅ Login with new password

### Error Test Cases
1. ❌ Request OTP with non-existent email (still returns success for security)
2. ❌ Verify invalid OTP (returns error)
3. ❌ Verify expired OTP (returns error)
4. ❌ Reset password with invalid OTP (returns error)
5. ❌ Reset password with weak password (validation error)

### Security Test Cases
1. 🔒 OTP expires after 10 minutes
2. 🔒 OTP is single-use (cleared after successful reset)
3. 🔒 All refresh tokens cleared on password reset
4. 🔒 Rate limiting prevents abuse

## Available Test Users
- operations@example.com / operations123
- manager@example.com / manager123
- david@gmail.com (agent)

## OTP Format
- 6 digits (100000 - 999999)
- Numeric only
- Expires in 10 minutes
- Single use

## Endpoints Summary
- `POST /api/auth/forgot-password` - Request OTP
- `POST /api/auth/verify-otp` - Verify OTP (optional)
- `POST /api/auth/reset-password` - Reset password with OTP