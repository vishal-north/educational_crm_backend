# Commission Approval Workflow

## Overview
The commission approval workflow adds a two-step process for managing agent commissions:
1. **Approval** (Manager/Admin/Superadmin) - Verify and approve commission eligibility
2. **Payment** (Admin/Superadmin only) - Mark approved commissions as paid

## Schema Changes

### Commission Model
Added three new fields to the Commission schema:

```javascript
{
  isApproved: Boolean (default: false),
  approvedBy: ObjectId (ref: User),
  approvedAt: Date
}
```

## API Endpoints

### 1. Get All Commissions
```
GET /api/commissions
```

**Authorization:**
- Agents: See only their own commissions
- Operations/Manager/Admin/Superadmin: See all commissions

**Query Parameters:**
- `agent` (optional): Filter by agent ID
- `status` (optional): Filter by status ('pending' or 'paid')
- `isApproved` (optional): Filter by approval status ('true' or 'false')
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "commission_id",
      "agent": {
        "_id": "agent_id",
        "name": "Agent Name",
        "email": "agent@example.com"
      },
      "application": {
        "_id": "application_id",
        "status": "approved",
        "student": { "name": "Student Name" },
        "course": {
          "name": "Course Name",
          "fees": 15500,
          "university": {
            "name": "University Name",
            "country": "UK"
          }
        }
      },
      "amount": 7750,
      "status": "pending",
      "isApproved": false,
      "approvedBy": null,
      "approvedAt": null,
      "createdAt": "2026-01-15T10:00:00.000Z",
      "updatedAt": "2026-01-15T10:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "pages": 3
  }
}
```

### 2. Get Commission by ID
```
GET /api/commissions/:id
```

**Authorization:**
- Agents: Can only view their own commissions
- Operations/Manager/Admin/Superadmin: Can view any commission

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "commission_id",
    "agent": { "name": "Agent Name", "email": "agent@example.com" },
    "application": { /* full application details */ },
    "amount": 7750,
    "status": "pending",
    "isApproved": true,
    "approvedBy": {
      "_id": "manager_id",
      "name": "Manager Name",
      "email": "manager@example.com"
    },
    "approvedAt": "2026-01-16T09:30:00.000Z",
    "createdAt": "2026-01-15T10:00:00.000Z",
    "updatedAt": "2026-01-16T09:30:00.000Z"
  }
}
```

### 3. Approve Commission
```
PATCH /api/commissions/:id/approve
```

**Authorization:** Manager, Admin, Superadmin only

**Request:** No body required

**Response:**
```json
{
  "success": true,
  "message": "Commission approved successfully",
  "data": {
    "_id": "commission_id",
    "agent": { "name": "Agent Name" },
    "amount": 7750,
    "status": "pending",
    "isApproved": true,
    "approvedBy": {
      "_id": "manager_id",
      "name": "Manager Name",
      "email": "manager@example.com"
    },
    "approvedAt": "2026-01-16T09:30:00.000Z"
  }
}
```

**Validation:**
- Commission must exist
- Commission must not already be approved
- Creates audit log entry: `COMMISSION_APPROVED`

### 4. Update Commission Status
```
PATCH /api/commissions/:id/status
```

**Authorization:** Admin, Superadmin only

**Request Body:**
```json
{
  "status": "paid"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Commission status updated successfully",
  "data": {
    "_id": "commission_id",
    "agent": { "name": "Agent Name" },
    "amount": 7750,
    "status": "paid",
    "isApproved": true,
    "approvedBy": { "name": "Manager Name" },
    "approvedAt": "2026-01-16T09:30:00.000Z",
    "updatedAt": "2026-01-16T10:00:00.000Z"
  }
}
```

**Validation:**
- Commission must exist
- **CRITICAL:** Commission must be approved (`isApproved: true`) before status can be changed to 'paid'
- Creates audit log entry: `COMMISSION_STATUS_UPDATED`

**Error Response (if not approved):**
```json
{
  "success": false,
  "error": {
    "type": "ValidationError",
    "message": "Commission must be approved before marking as paid"
  }
}
```

## Workflow

### Step 1: Commission Creation (Automatic)
When an application is approved:
1. System automatically creates commission with `isApproved: false`, `status: 'pending'`
2. Commission is linked to agent and application

### Step 2: Commission Approval (Manager/Admin/Superadmin)
Manager reviews commission and approves:
```bash
PATCH /api/commissions/{commission_id}/approve
```

This sets:
- `isApproved: true`
- `approvedBy: {manager_id}`
- `approvedAt: {current_timestamp}`

### Step 3: Mark as Paid (Admin/Superadmin only)
After approval, admin can mark as paid:
```bash
PATCH /api/commissions/{commission_id}/status
Content-Type: application/json

{
  "status": "paid"
}
```

This updates:
- `status: 'paid'`
- `updatedAt: {current_timestamp}`

## Report Updates

All commission reports now include approval status:

### Agent Overview Report
```json
{
  "revenue": {
    "totalCommissions": 15500,
    "paidCommissions": 7750,
    "pendingCommissions": 7750,
    "approvedCommissions": 2,
    "unapprovedCommissions": 1,
    "currency": "USD"
  }
}
```

### Agent Revenue Report
```json
{
  "summary": {
    "approvedCommissions": 2,
    "unapprovedCommissions": 1
  },
  "commissions": [
    {
      "commissionId": "...",
      "amount": 7750,
      "status": "pending",
      "isApproved": true,
      "approvedBy": { "name": "Manager Name", "email": "manager@example.com" },
      "approvedAt": "2026-01-16T09:30:00.000Z"
    }
  ]
}
```

### Operations Revenue Report
```json
{
  "summary": {
    "approvedCommissions": 15,
    "unapprovedCommissions": 5
  },
  "recentCommissions": [
    {
      "isApproved": true,
      "approvedBy": { "name": "Manager Name" },
      "approvedAt": "2026-01-16T09:30:00.000Z"
    }
  ]
}
```

## Audit Logging

### Commission Approved
```json
{
  "user": "manager_id",
  "action": "COMMISSION_APPROVED",
  "resource": "Commission",
  "resourceId": "commission_id",
  "details": {
    "commissionId": "...",
    "agentId": "...",
    "agentName": "Agent Name",
    "amount": 7750,
    "applicationId": "...",
    "studentName": "Student Name",
    "courseName": "Course Name",
    "universityName": "University Name"
  }
}
```

### Commission Status Updated
```json
{
  "user": "admin_id",
  "action": "COMMISSION_STATUS_UPDATED",
  "resource": "Commission",
  "resourceId": "commission_id",
  "details": {
    "commissionId": "...",
    "agentId": "...",
    "agentName": "Agent Name",
    "amount": 7750,
    "statusChange": { "from": "pending", "to": "paid" },
    "applicationId": "...",
    "studentName": "Student Name",
    "courseName": "Course Name",
    "universityName": "University Name"
  }
}
```

## Testing

### Test Scenario 1: Approve Commission
```bash
# Login as manager
POST /api/auth/login
{
  "email": "manager@example.com",
  "password": "manager123"
}

# Get unapproved commissions
GET /api/commissions?isApproved=false

# Approve a commission
PATCH /api/commissions/{commission_id}/approve
```

### Test Scenario 2: Try to Pay Unapproved Commission (Should Fail)
```bash
# Login as admin
POST /api/auth/login
{
  "email": "admin@example.com",
  "password": "admin123"
}

# Try to mark unapproved commission as paid (should fail)
PATCH /api/commissions/{unapproved_commission_id}/status
{
  "status": "paid"
}

# Expected: 400 error "Commission must be approved before marking as paid"
```

### Test Scenario 3: Complete Workflow
```bash
# 1. Manager approves commission
PATCH /api/commissions/{commission_id}/approve

# 2. Admin marks as paid
PATCH /api/commissions/{commission_id}/status
{
  "status": "paid"
}

# 3. Verify in reports
GET /api/reports/agent/{agent_id}/revenue
```

## Role Permissions Summary

| Action | Agent | Operations | Manager | Admin | Superadmin |
|--------|-------|-----------|---------|-------|------------|
| View own commissions | ✅ | ✅ | ✅ | ✅ | ✅ |
| View all commissions | ❌ | ✅ | ✅ | ✅ | ✅ |
| Approve commission | ❌ | ❌ | ✅ | ✅ | ✅ |
| Update status to paid | ❌ | ❌ | ❌ | ✅ | ✅ |

## Files Modified/Created

### Created:
- `src/services/commissionService.js` - Commission business logic
- `src/controllers/commissionController.js` - Commission API handlers
- `src/routes/commissions.js` - Commission routes
- `src/validators/commissionValidators.js` - Request validation schemas
- `COMMISSION_APPROVAL_WORKFLOW.md` - This documentation

### Modified:
- `src/models/Commission.js` - Added approval fields
- `src/app.js` - Registered commission routes
- `src/services/reportService.js` - Updated reports to include approval status

## Notes

1. **Backward Compatibility**: Existing commissions will have `isApproved: false` by default
2. **Security**: Two-step approval prevents accidental or unauthorized payments
3. **Audit Trail**: All approvals and status changes are logged
4. **Validation**: Cannot mark as paid without approval
5. **Reports**: All reports now show approval status for better tracking
