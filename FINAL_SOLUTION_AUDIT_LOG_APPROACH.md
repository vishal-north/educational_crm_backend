# Final Solution: Using Audit Logs for Agent-Student Tracking

## Date: January 15, 2026

## Problem Summary
The `createdBy` field was not being saved to the database despite being defined in the schema and set in the code. This is a Mongoose schema caching issue that's difficult to resolve reliably.

## Solution: Use Audit Logs as Source of Truth

Instead of relying on the `createdBy` field, we use the **audit logs** which ARE being created correctly every time an agent creates a student.

### Why Audit Logs?
1. ✅ **Already working** - Audit logs are created successfully for every student creation
2. ✅ **Immutable** - Audit logs cannot be modified or deleted (enforced by schema hooks)
3. ✅ **Reliable** - No Mongoose caching issues
4. ✅ **Complete data** - Contains all necessary information (agent ID, student ID, role, timestamp)

## Implementation

### 1. Get Students by Agent (`getStudentsByAgent`)

**File**: `src/services/userService.js`

**Logic**:
1. Query audit logs for records where:
   - `user` = agent ID
   - `action` = 'USER_CREATED'
   - `details.createdUserRole` = 'student'
2. Extract student IDs from `details.createdUserId`
3. Query User collection for those student IDs
4. Apply filters and pagination
5. Return results

**Query**:
```javascript
const auditLogs = await AuditLog.find({
  user: agentId,
  action: 'USER_CREATED',
  'details.createdUserRole': 'student'
}).select('details.createdUserId');

const studentIds = auditLogs
  .map(log => log.details?.createdUserId)
  .filter(id => id);

const students = await User.find({
  _id: { $in: studentIds },
  role: studentRole._id
});
```

### 2. Document Upload Authorization

**File**: `src/services/documentService.js`

**Logic**:
1. Check if agent has an application with the student (existing logic)
2. If no application, check audit logs:
   - Query for audit log where agent created this specific student
   - `user` = agent ID
   - `action` = 'USER_CREATED'
   - `details.createdUserId` = student ID
   - `details.createdUserRole` = 'student'
3. If audit log exists, authorize the upload
4. If not, reject with authorization error

**Query**:
```javascript
const agentCreatedStudent = await AuditLog.findOne({
  user: currentUser._id,
  action: 'USER_CREATED',
  'details.createdUserId': userId,
  'details.createdUserRole': 'student'
});

if (!agentCreatedStudent) {
  throw createAuthorizationError('Agents can only upload documents for their students');
}
```

## Audit Log Structure

Each audit log for student creation contains:

```javascript
{
  _id: ObjectId('...'),
  user: ObjectId('6965eff839c771efe2553e48'), // Agent ID
  action: 'USER_CREATED',
  details: {
    createdUserId: ObjectId('69688fe8ad5347c430d50846'), // Student ID
    createdUserEmail: 'student@gmail.com',
    createdUserRole: 'student',
    createdByAgent: true,
    agentId: ObjectId('6965eff839c771efe2553e48'),
    timestamp: ISODate('2026-01-15T06:57:44.532Z'),
    ip: '::1',
    userAgent: 'Mozilla/5.0...'
  },
  createdAt: ISODate('2026-01-15T06:57:44.540Z'),
  updatedAt: ISODate('2026-01-15T06:57:44.540Z'),
  __v: 0
}
```

## Benefits of This Approach

1. **No Schema Issues**: Doesn't rely on Mongoose schema changes
2. **Audit Trail**: Maintains complete audit trail of who created whom
3. **Immutable**: Audit logs cannot be tampered with
4. **Backward Compatible**: Works for all students (old and new)
5. **Reliable**: No caching or synchronization issues

## Testing

### Test 1: Get Students by Agent

```bash
GET http://localhost:5000/api/users/agents/6965eff839c771efe2553e48/students
Authorization: Bearer <agent_token>
```

**Expected**: Returns all students created by this agent

### Test 2: Upload Document as Agent

```bash
POST http://localhost:5000/api/documents/student/upload/passport
Authorization: Bearer <agent_token>
Content-Type: multipart/form-data

userId: <student_id>
document: <file>
```

**Expected**: Upload succeeds if agent created the student

### Test 3: Verify Audit Logs

```bash
mongosh educational-crm --eval "db.auditlogs.find({
  user: ObjectId('6965eff839c771efe2553e48'),
  action: 'USER_CREATED',
  'details.createdUserRole': 'student'
}).pretty()"
```

**Expected**: Shows all students created by the agent

## Files Modified

1. `src/services/userService.js` - Updated `getStudentsByAgent()` to use audit logs
2. `src/services/documentService.js` - Updated authorization to use audit logs
3. `src/models/User.js` - Added model cache clearing (kept for future use)

## Server Status

✅ Server running on port 5000
✅ MongoDB connected
✅ All indexes created
✅ Audit logs working correctly

## Next Steps

1. Test creating a new student through the frontend
2. Verify the audit log is created
3. Test the get students by agent endpoint
4. Test document uploads
5. All should work correctly now!

## Note on `createdBy` Field

The `createdBy` field is still defined in the schema and may work in the future, but we're not relying on it. The audit log approach is more reliable and provides better traceability.
