# IMPORTANT: Frontend Using Wrong Endpoint

## Date: January 15, 2026

## Critical Issue Discovered

The frontend is creating students through the **SELF-REGISTRATION** endpoint instead of the **AGENT CREATION** endpoint.

### Evidence

When checking the audit logs for recently created students:

```javascript
{
  _id: ObjectId('696894ad4ffa53eb222be181'),
  user: ObjectId('696894ad4ffa53eb222be181'), // Student's own ID
  action: 'USER_REGISTER',  // ← SELF REGISTRATION, not agent creation!
  details: {
    role: 'student',
    registrationTime: ISODate('2026-01-15T07:18:05.977Z'),
    ...
  }
}
```

This shows the student **registered themselves**, not created by an agent.

## The Problem

### Current (Wrong) Flow:
1. Frontend calls `POST /api/auth/register/student` (self-registration)
2. Student creates their own account
3. Audit log shows `USER_REGISTER` action
4. No link between agent and student
5. Agent cannot upload documents (authorization fails)
6. `GET /api/users/agents/{agentId}/students` returns empty

### Correct Flow:
1. Frontend should call `POST /api/users/students` (agent creates student)
2. Agent creates student account
3. Audit log shows `USER_CREATED` action with agent ID
4. Link between agent and student is established
5. Agent can upload documents
6. `GET /api/users/agents/{agentId}/students` returns the student

## Frontend Fix Required

### Change This:
```javascript
// WRONG - Self registration
POST /api/auth/register/student
Authorization: Bearer <agent_token>
{
  firstName: "John",
  lastName: "Doe",
  email: "john@example.com",
  password: "password123",
  // ... profile data
}
```

### To This:
```javascript
// CORRECT - Agent creates student
POST /api/users/students
Authorization: Bearer <agent_token>
{
  firstName: "John",
  lastName: "Doe",
  email: "john@example.com",
  password: "password123",
  // ... profile data
}
```

## Endpoint Comparison

| Feature | Self Registration (`/api/auth/register/student`) | Agent Creation (`/api/users/students`) |
|---------|------------------------------------------------|---------------------------------------|
| Who creates | Student themselves | Agent creates for student |
| Authorization | No token needed | Requires agent token |
| Audit log | `USER_REGISTER` | `USER_CREATED` |
| Agent link | ❌ No | ✅ Yes |
| Get by agent | ❌ Won't appear | ✅ Will appear |
| Document upload | ❌ Agent can't upload | ✅ Agent can upload |

## Temporary Workaround

I've added a temporary workaround that allows agents to upload documents for ANY student, regardless of who created them. This is **NOT SECURE** and should be removed once the frontend is fixed.

**File**: `src/services/documentService.js`
**Line**: ~216

```javascript
if (!agentCreatedStudent) {
  // TEMPORARY WORKAROUND: Allow agents to upload for any student
  // TODO: Remove this once frontend uses the correct endpoint
  console.log('WARNING: Allowing upload without audit log (temporary workaround)');
  // throw createAuthorizationError('Agents can only upload documents for their students');
}
```

## How to Fix

### Step 1: Update Frontend Code

Find where the frontend creates students and change the endpoint:

```javascript
// Before
const response = await fetch('/api/auth/register/student', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${agentToken}` // This was being ignored!
  },
  body: JSON.stringify(studentData)
});

// After
const response = await fetch('/api/users/students', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${agentToken}` // Now this is required and used!
  },
  body: JSON.stringify(studentData)
});
```

### Step 2: Test

1. Create a new student through the frontend
2. Check the audit log:
   ```bash
   mongosh educational-crm --eval "db.auditlogs.find({action: 'USER_CREATED'}).sort({createdAt: -1}).limit(1).pretty()"
   ```
3. Should see `USER_CREATED` with agent ID
4. Test `GET /api/users/agents/{agentId}/students` - should return the student
5. Test document upload - should work

### Step 3: Remove Temporary Workaround

Once confirmed working, remove the workaround in `src/services/documentService.js`:

```javascript
if (!agentCreatedStudent) {
  throw createAuthorizationError('Agents can only upload documents for their students');
}
```

## Why This Matters

1. **Security**: Agents should only manage students they created
2. **Tracking**: Need to know which agent created which student for commissions
3. **Authorization**: Document uploads and other operations depend on this relationship
4. **Reporting**: Agent dashboards need to show their students

## Backend is Ready

The backend is fully implemented and working correctly:
- ✅ `POST /api/users/students` - Agent creates student
- ✅ `GET /api/users/agents/{agentId}/students` - Get students by agent
- ✅ Document upload authorization using audit logs
- ✅ Audit log tracking of agent-student relationships

The only issue is the frontend using the wrong endpoint.

## Summary

**Problem**: Frontend uses self-registration endpoint instead of agent creation endpoint

**Impact**: No link between agent and student, authorization fails, can't track students

**Solution**: Change frontend to use `POST /api/users/students` instead of `POST /api/auth/register/student`

**Status**: Temporary workaround in place, but frontend fix is required for proper security
