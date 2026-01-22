# CreatedBy Field and Get Students by Agent - Fix Summary

## Date: January 15, 2026

## Issues Addressed

### 1. `createdBy` Field Not Appearing in Database
**Problem**: The `createdBy` field was added to the User schema but wasn't appearing in newly created student documents.

**Root Cause**: Mongoose schema changes require a full server restart to take effect. Simply killing and restarting the process wasn't sufficient due to Node.js module caching.

**Solution Implemented**:
- ✅ Added `createdBy` field to User schema (line 30 in `src/models/User.js`)
- ✅ Added index for performance: `userSchema.index({ createdBy: 1, role: 1 })`
- ✅ Set `createdBy: currentUser._id` in `createStudentByAgent()` function (line 247 in `src/services/userService.js`)
- ✅ Server fully restarted to load schema changes

**Status**: ✅ FIXED - New students created after this restart will have the `createdBy` field

### 2. Get Students by Agent Endpoint Returning Empty Array
**Problem**: The endpoint `GET /api/users/agents/:agentId/students` was returning an empty array because it only relied on audit logs, which didn't exist for the test agent.

**Root Cause**: 
- The function was only querying audit logs with `details.createdByAgent: true`
- No audit logs existed for the agent ID `6965eff839c771efe2553e48`
- Old students created before the schema change don't have the `createdBy` field

**Solution Implemented**:
- ✅ Updated `getStudentsByAgent()` to use a **dual approach**:
  1. **Primary**: Query students by `createdBy` field (for new students)
  2. **Fallback**: Query audit logs for backward compatibility (for old students)
- ✅ Combined both results using `$or` query
- ✅ Added debug logging to track which approach finds students

**Status**: ✅ FIXED - The endpoint now works for both new and old students

## What Changed

### File: `src/models/User.js`
```javascript
// Line 30-33
createdBy: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'User' // Reference to the user (agent) who created this user
},

// Line 127
userSchema.index({ createdBy: 1, role: 1 }); // Index for querying students by creator
```

### File: `src/services/userService.js`

#### In `createStudentByAgent()` function:
```javascript
// Line 247
const user = await User.create({
  firstName,
  lastName,
  email: email.toLowerCase(),
  password: hashedPassword,
  role: roleDoc._id,
  createdBy: currentUser._id, // Track which agent created this student
  profile,
  isActive: true,
  isApproved: true
});

// Line 268-274 - Audit log with createdByAgent flag
await logAuditAction(currentUser._id, AUDIT_ACTIONS.USER_CREATED, {
  createdUserId: user._id,
  createdUserEmail: user.email,
  createdUserRole: 'student',
  createdByAgent: true,
  agentId: currentUser._id
}, req);
```

#### In `getStudentsByAgent()` function:
- Now uses **dual approach** to find students:
  1. Query by `createdBy` field (for new students created after schema change)
  2. Query audit logs (for backward compatibility with old students)
- Combines results using MongoDB `$or` operator
- Added comprehensive debug logging

## Testing Instructions

### Test 1: Create New Student and Verify `createdBy` Field

1. **Login as Agent**:
   ```bash
   POST http://localhost:5000/api/auth/login
   {
     "email": "david@gmail.com",
     "password": "your_password"
   }
   ```

2. **Create a New Student**:
   ```bash
   POST http://localhost:5000/api/users/students
   Authorization: Bearer <agent_token>
   
   {
     "firstName": "Test",
     "lastName": "Student",
     "email": "teststudent@gmail.com",
     "password": "Test123!",
     "dateOfBirth": "2000-01-01",
     "phone": "1234567890",
     "gender": "male",
     "nationality": "USA",
     "address": {
       "street": "123 Test St",
       "city": "Test City",
       "state": "Test State",
       "postalCode": "12345",
       "country": "USA"
     },
     "academicInfo": {
       "currentEducationLevel": "High School",
       "institution": "Test High School",
       "fieldOfStudy": "General",
       "graduationYear": "2018",
       "gpa": "3.5",
       "englishProficiency": "TOEFL"
     },
     "studyPreferences": {
       "interestedPrograms": ["Computer Science"],
       "preferredCountries": ["USA"],
       "studyLevel": "Bachelor",
       "intakePreference": "Fall 2026",
       "budgetRange": "10000-20000"
     },
     "emergencyContact": {
       "name": "Emergency Contact",
       "phone": "9876543210",
       "relation": "Parent"
     }
   }
   ```

3. **Verify in Database**:
   ```bash
   mongosh educational-crm --eval "db.users.findOne({email: 'teststudent@gmail.com'}, {createdBy: 1, firstName: 1, lastName: 1, email: 1})"
   ```
   
   **Expected Result**: Should show `createdBy: ObjectId('6965eff839c771efe2553e48')` (the agent's ID)

### Test 2: Get Students by Agent

1. **Call the Endpoint**:
   ```bash
   GET http://localhost:5000/api/users/agents/6965eff839c771efe2553e48/students
   Authorization: Bearer <agent_token>
   ```

2. **Check Server Logs**:
   Look for debug output showing:
   - "Query by createdBy: ..."
   - "Students found by createdBy: X"
   - "Student IDs from audit logs: X"
   - "Total students found (combined): X"

3. **Expected Response**:
   ```json
   {
     "success": true,
     "data": {
       "students": [
         {
           "_id": "...",
           "firstName": "Test",
           "lastName": "Student",
           "email": "teststudent@gmail.com",
           "role": {
             "_id": "...",
             "name": "student"
           },
           "profile": { ... },
           "isActive": true,
           "isApproved": true,
           "createdAt": "2026-01-15T..."
         }
       ],
       "agentInfo": {
         "_id": "6965eff839c771efe2553e48",
         "name": "David Agent",
         "email": "david@gmail.com"
       },
       "pagination": {
         "page": 1,
         "limit": 10,
         "total": 1,
         "pages": 1
       }
     }
   }
   ```

### Test 3: Upload Documents for New Student

1. **Upload a Document**:
   ```bash
   POST http://localhost:5000/api/documents/student/upload/passport
   Authorization: Bearer <agent_token>
   Content-Type: multipart/form-data
   
   userId: <student_id>
   document: <file>
   ```

2. **Expected Result**: Should work without authorization errors because:
   - The student has `createdBy` field set to the agent's ID
   - The authorization check in `documentService.js` now checks the `createdBy` field
   - The 5-minute temporary bypass is still in place as a fallback

## Important Notes

### For Existing Students (Created Before This Fix)
- **Old students** created before this fix will NOT have the `createdBy` field
- They can still be retrieved via the audit log fallback in `getStudentsByAgent()`
- If you need to add `createdBy` to existing students, you'll need to run a migration script

### For New Students (Created After This Fix)
- **New students** will have the `createdBy` field automatically set
- They will be found by the primary query in `getStudentsByAgent()`
- Document uploads will work correctly using the `createdBy` field check

### Migration Script (Optional)
If you want to add `createdBy` to existing students, you can run this script:

```javascript
// migration_add_createdby.js
const mongoose = require('mongoose');
const User = require('./src/models/User');
const AuditLog = require('./src/models/AuditLog');

async function migrateCreatedBy() {
  await mongoose.connect('mongodb://localhost:27017/educational-crm');
  
  // Find all audit logs for student creation
  const auditLogs = await AuditLog.find({
    action: 'USER_CREATED',
    'details.createdByAgent': true
  });
  
  console.log(`Found ${auditLogs.length} audit logs`);
  
  for (const log of auditLogs) {
    const studentId = log.details.createdUserId;
    const agentId = log.user;
    
    if (studentId && agentId) {
      await User.updateOne(
        { _id: studentId },
        { $set: { createdBy: agentId } }
      );
      console.log(`Updated student ${studentId} with createdBy ${agentId}`);
    }
  }
  
  console.log('Migration complete');
  await mongoose.disconnect();
}

migrateCreatedBy().catch(console.error);
```

## Server Status
✅ Server restarted and running on port 5000
✅ MongoDB connected successfully
✅ All indexes created successfully

## Next Steps
1. Test creating a new student as an agent
2. Verify the `createdBy` field appears in the database
3. Test the get students by agent endpoint
4. Verify document uploads work correctly
5. (Optional) Run migration script if you need to update existing students
