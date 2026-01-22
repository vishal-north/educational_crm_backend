# Forgot Password API Documentation (OTP-Based)

## Overview
The forgot password functionality uses OTP (One-Time Password) based authentication for secure password reset. Users receive a 6-digit OTP that expires in 10 minutes.

## Flow
1. User requests password reset with email
2. System generates 6-digit OTP and stores it in database
3. OTP is displayed in terminal (for development) / sent via email (production)
4. User can optionally verify OTP first (recommended for better UX)
5. User enters email + OTP + new password to reset
6. System validates OTP and updates password
7. All refresh tokens are cleared (forces re-login on all devices)

## Endpoints

### 1. Request Password Reset
**POST** `/api/auth/forgot-password`

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "message": "If an account with that email exists, an OTP has been sent to your email.",
  "otp": "123456" // Only in development mode
}
```

**Security Notes:**
- Always returns success message (doesn't reveal if email exists)
- Only active users can reset passwords
- Rate limited to prevent abuse
- OTP expires in 10 minutes

### 2. Verify OTP (Optional)
**POST** `/api/auth/verify-otp`

**Request Body:**
```json
{
  "email": "user@example.com",
  "otp": "123456"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP verified successfully. You can now reset your password."
}
```

**Benefits:**
- Better user experience (validates OTP before password entry)
- Prevents user from entering new password with invalid OTP

### 3. Reset Password
**POST** `/api/auth/reset-password`

**Request Body:**
```json
{
  "email": "user@example.com",
  "otp": "123456",
  "newPassword": "NewSecurePassword123!"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Password has been reset successfully. Please log in with your new password."
}
```

**Password Requirements:**
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter  
- At least one number
- At least one special character

## Security Features

### OTP Security
- 6-digit numeric OTP (100,000 - 999,999)
- OTP expires after 10 minutes
- OTP is stored directly in database (no hashing needed)
- Single-use OTP (cleared after successful reset)

### Rate Limiting
- All endpoints are protected by rate limiting
- Prevents brute force attacks on OTP

### Audit Logging
- All password reset requests are logged
- OTP verification attempts are logged
- All successful password resets are logged
- Includes IP address and timestamp

### Additional Security
- All refresh tokens are cleared on password reset
- Forces user to log in again on all devices
- Inactive users cannot reset passwords

## Database Changes

### User Model Updates
New fields added to User schema:
```javascript
passwordResetOTP: {
  type: String,
  default: null
},
passwordResetOTPExpires: {
  type: Date,
  default: null
}
```

### New Methods
- `user.createPasswordResetOTP()` - Generates and stores 6-digit OTP
- `user.clearPasswordResetOTP()` - Clears OTP fields

## Development Testing

### Terminal Output
When you request a password reset in development, you'll see:

```
=================================
🔐 PASSWORD RESET OTP
=================================
Email: user@example.com
OTP: 123456
Expires: 1/19/2026, 3:45:30 PM
=================================
```

### Testing Flow
```bash
# 1. Request OTP
curl -X POST http://localhost:5000/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}'

# 2. Verify OTP (optional)
curl -X POST http://localhost:5000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","otp":"123456"}'

# 3. Reset password
curl -X POST http://localhost:5000/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","otp":"123456","newPassword":"NewPassword123!"}'
```

## Production Considerations

### Email Integration
For production, integrate with email service providers:
- SendGrid
- AWS SES
- Nodemailer with SMTP
- Twilio SendGrid

### OTP Delivery
```javascript
// Example email template
const emailTemplate = `
Your password reset OTP is: ${otp}
This OTP will expire in 10 minutes.
If you didn't request this, please ignore this email.
`;
```

## Error Handling
- Invalid/expired OTP returns "Invalid or expired OTP"
- Validation errors for email format and OTP format
- Password validation errors
- Rate limiting errors
- All errors follow standard API error format

## Audit Trail
Password reset activities logged:
- `PASSWORD_RESET_REQUESTED` - When user requests OTP
- `PASSWORD_RESET_OTP_VERIFIED` - When OTP is verified (optional step)
- `PASSWORD_RESET_COMPLETED` - When password is successfully reset

All logs include user ID, email, timestamp, IP address, and method ('OTP').