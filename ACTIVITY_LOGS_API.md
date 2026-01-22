# Activity Logs API Documentation

## Overview
The Activity Logs API provides endpoints to retrieve activity logs and audit logs from the Educational CRM system. These endpoints are restricted to admin and superadmin users only for security purposes.

## Base URL
All endpoints are prefixed with `/api/logs`

## Authentication
All endpoints require:
- Valid JWT token in Authorization header: `Authorization: Bearer <token>`
- Admin or SuperAdmin role

## Activity Log Endpoints

### 1. Get All Activity Logs
**GET** `/api/logs/activity`

Retrieves all activity logs with optional filtering.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 50, max: 100)
- `userId` (optional): Filter by user ID (24-character MongoDB ObjectId)
- `action` (optional): Filter by action (CREATE, READ, UPDATE, DELETE, SEARCH, etc.)
- `resource` (optional): Filter by resource type (user, application, course, etc.)
- `resourceId` (optional): Filter by specific resource ID
- `startDate` (optional): Filter from date (ISO 8601 format)
- `endDate` (optional): Filter to date (ISO 8601 format)

**Example:**
```bash
GET /api/logs/activity?page=1&limit=20&action=CREATE&resource=user
```

### 2. Get User Activity Logs
**GET** `/api/logs/activity/user/:userId`

Retrieves activity logs for a specific user.

**Path Parameters:**
- `userId`: User ID (24-character MongoDB ObjectId)

**Query Parameters:** Same as above (except userId)

**Example:**
```bash
GET /api/logs/activity/user/507f1f77bcf86cd799439011?action=READ&startDate=2026-01-01T00:00:00.000Z
```

### 3. Get Resource Activity Logs
**GET** `/api/logs/activity/resource/:resourceType/:resourceId`

Retrieves activity logs for a specific resource.

**Path Parameters:**
- `resourceType`: Type of resource (user, application, course, university, etc.)
- `resourceId`: Resource ID (24-character MongoDB ObjectId)

**Query Parameters:** Same as above (except resource and resourceId)

**Example:**
```bash
GET /api/logs/activity/resource/application/507f1f77bcf86cd799439011
```

## Audit Log Endpoints

### 4. Get All Audit Logs
**GET** `/api/logs/audit`

Retrieves all audit logs with optional filtering.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 50, max: 100)
- `userId` (optional): Filter by user ID
- `action` (optional): Filter by audit action (USER_LOGIN, USER_LOGOUT, etc.)
- `startDate` (optional): Filter from date (ISO 8601 format)
- `endDate` (optional): Filter to date (ISO 8601 format)

**Example:**
```bash
GET /api/logs/audit?action=USER_LOGIN&startDate=2026-01-01T00:00:00.000Z
```

### 5. Get User Audit Logs
**GET** `/api/logs/audit/user/:userId`

Retrieves audit logs for a specific user.

**Path Parameters:**
- `userId`: User ID (24-character MongoDB ObjectId)

**Query Parameters:** Same as above (except userId)

**Example:**
```bash
GET /api/logs/audit/user/507f1f77bcf86cd799439011
```

## Helper Endpoints

### 6. Get Log Metadata
**GET** `/api/logs/metadata`

Returns available actions and resource types for filtering.

**Response:**
```json
{
  "success": true,
  "message": "Log metadata retrieved successfully",
  "data": {
    "activityActions": ["CREATE", "READ", "UPDATE", "DELETE", "SEARCH", "UPLOAD", "DOWNLOAD", "APPROVE", "REJECT", "SUBMIT"],
    "resourceTypes": ["user", "application", "course", "university", "document", "commission", "resource", "task", "dashboard", "country", "intake"]
  }
}
```

## Response Format

All endpoints return responses in this format:

**Success Response:**
```json
{
  "success": true,
  "message": "Activity logs retrieved successfully",
  "data": {
    "logs": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "user": {
          "_id": "507f1f77bcf86cd799439012",
          "name": "John Doe",
          "email": "john@example.com",
          "role": "admin"
        },
        "action": "CREATE",
        "resource": "user",
        "resourceId": "507f1f77bcf86cd799439013",
        "details": {
          "changes": {...},
          "timestamp": "2026-01-12T10:30:00.000Z",
          "ip": "192.168.1.1",
          "userAgent": "Mozilla/5.0...",
          "method": "POST",
          "url": "/api/users"
        },
        "createdAt": "2026-01-12T10:30:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 150,
      "pages": 3
    }
  }
}
```

**Error Response:**
```json
{
  "success": false,
  "error": {
    "type": "AuthorizationError",
    "message": "Access denied. Admin role required."
  }
}
```

## Available Actions

### Activity Actions:
- `CREATE` - Resource creation
- `READ` - Resource access/viewing
- `UPDATE` - Resource modification
- `DELETE` - Resource deletion
- `SEARCH` - Search operations
- `UPLOAD` - File uploads
- `DOWNLOAD` - File downloads
- `APPROVE` - Approval actions
- `REJECT` - Rejection actions
- `SUBMIT` - Submission actions

### Audit Actions:
- `USER_LOGIN` - User login events
- `USER_LOGOUT` - User logout events
- `USER_REGISTER` - User registration
- `USER_CREATED` - User creation by admin
- `USER_UPDATED` - User profile updates
- `USER_DELETED` - User deletion
- `USER_APPROVED` - User approval
- `ROLE_CHANGED` - Role modifications
- `PASSWORD_CHANGED` - Password changes
- `ADMIN_ACTION` - Administrative actions
- `SYSTEM_CONFIG_CHANGED` - System configuration changes
- `DATA_EXPORT` - Data export operations
- `BULK_OPERATION` - Bulk operations

### Resource Types:
- `user` - User resources
- `application` - Student applications
- `course` - University courses
- `university` - Universities
- `document` - Documents/files
- `commission` - Commission records
- `resource` - Learning resources
- `task` - Tasks
- `dashboard` - Dashboard access
- `country` - Countries
- `intake` - Intake periods

## Security Notes

1. All log endpoints require admin or superadmin authentication
2. Activity logs are immutable - they cannot be modified or deleted
3. Logs automatically expire after 1 year (configurable)
4. IP addresses and user agents are logged for security auditing
5. Sensitive data is not stored in log details

## Rate Limiting

Log endpoints use the standard API rate limiting:
- 100 requests per 15 minutes per IP
- Additional speed limiting after 50 requests

## Examples

### Get recent login activities:
```bash
curl -X GET "http://localhost:5000/api/logs/audit?action=USER_LOGIN&limit=10" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Get all activities for a specific user:
```bash
curl -X GET "http://localhost:5000/api/logs/activity/user/507f1f77bcf86cd799439011" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Get all document-related activities:
```bash
curl -X GET "http://localhost:5000/api/logs/activity?resource=document&action=UPLOAD" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```