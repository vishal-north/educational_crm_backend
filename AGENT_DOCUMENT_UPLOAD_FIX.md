# Agent Document Upload Fix

## Problem

When an agent creates a new student and immediately tries to upload documents for that student, the upload fails with an authorization error:

```
"Agents can only upload documents for their students"
```

## Root Cause

The document upload authorization logic only checked if there was an **Application** relationship between the agent and student:

```javascript
const hasRelation = await Application.findOne({
  student: userId,
  agent: currentUser._id
});

if (!hasRelation) {
  throw createAuthorizationError('Agents can only upload documents for their students');
}
```

When an agent creates a new student, there's no application yet, so the authorization check fails.

## Solution

Modified the authorization logic to also check if the agent **created** the student by querying the audit log:

```javascript
if (userRole === 'agent') {
  // First check for application relationship
  const hasApplication = await Application.findOne({
    student: userId,
    agent: currentUser._id
  });
  
  // If no application, check if agent created this student
  if (!hasApplication) {
    const AuditLog = require('../models/AuditLog');
    const agentCreatedStudent = await AuditLog.findOne({
      user: currentUser._id,
      action: 'USER_CREATED',
      'details.createdUserId': userId,
      'details.createdByAgent': true
    });
    
    if (!agentCreatedStudent) {
      throw createAuthorizationError('Agents can only upload documents for their students');
    }
  }
}
```

## Files Modified

### `src/services/documentService.js`

Updated authorization logic in four functions:

1. **uploadDocument** - General document upload
2. **uploadStudentDocument** - Student-specific document upload with status update
3. **getDocumentsByUser** - Retrieve all documents for a user
4. **getStudentDocumentStatus** - Get document upload status

## How It Works

### Agent Creates Student
When an agent creates a student via `POST /api/users/students`, the system:
1. Creates the user in the database
2. Creates an audit log entry:
   ```javascript
   {
     user: agentId,
     action: 'USER_CREATED',
     details: {
       createdUserId: studentId,
       createdByAgent: true,
       agentId: agentId
     }
   }
   ```

### Agent Uploads Document
When the agent uploads a document via `POST /api/documents/student/upload/:documentType`:
1. System checks if there's an application relationship
2. If no application exists, checks the audit log for creation record
3. If either condition is true, upload is allowed
4. Document is saved and user's `profile.documentStatus` is updated

## Benefits

1. **Immediate Document Upload**: Agents can upload documents right after creating a student
2. **No Application Required**: Documents can be uploaded before creating an application
3. **Maintains Security**: Agents can only upload for students they created or have applications with
4. **Backward Compatible**: Existing functionality with applications still works

## Testing

### Test Case 1: Agent Creates Student and Uploads Document
```bash
# 1. Agent creates student
POST /api/users/students
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "password": "Pass123!",
  ...
}
# Response: { "_id": "student_id", ... }

# 2. Agent immediately uploads document (NO APPLICATION NEEDED)
POST /api/documents/student/upload/passport
Form Data:
  - document: passport.pdf
  - userId: student_id
# Response: { "success": true, "data": { "documentStatus": { "passport": { "uploaded": true } } } }
```

### Test Case 2: Agent with Application Uploads Document
```bash
# Agent has an application with student
POST /api/documents/student/upload/passport
Form Data:
  - document: passport.pdf
  - userId: student_id
# Response: Success (works as before)
```

### Test Case 3: Agent Tries to Upload for Unrelated Student
```bash
# Agent didn't create student and has no application
POST /api/documents/student/upload/passport
Form Data:
  - document: passport.pdf
  - userId: unrelated_student_id
# Response: { "error": "Agents can only upload documents for their students" }
```

## Database Impact

### Before Fix
```javascript
// User document
{
  "_id": "student_id",
  "profile": {
    "documentStatus": {
      "passport": { "uploaded": false }
    }
  }
}

// No Document record created (upload failed)
```

### After Fix
```javascript
// User document
{
  "_id": "student_id",
  "profile": {
    "documentStatus": {
      "passport": {
        "uploaded": true,
        "documentId": "doc_id",
        "uploadedAt": "2026-01-15T10:00:00.000Z"
      }
    }
  }
}

// Document record created
{
  "_id": "doc_id",
  "user": "student_id",
  "fileName": "passport.pdf",
  "filePath": "uploads/passport_123456_passport.pdf",
  "documentType": "passport"
}
```

## Frontend Impact

**No changes required!** The frontend can continue using the same API:

```javascript
// Create student
const createResponse = await fetch('/api/users/students', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(studentData)
});
const { _id: studentId } = await createResponse.json();

// Upload document immediately
const formData = new FormData();
formData.append('document', file);
formData.append('userId', studentId);

const uploadResponse = await fetch('/api/documents/student/upload/passport', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` },
  body: formData
});
// Now works! ✓
```

## Security Considerations

1. **Audit Trail**: All document uploads are logged with agent information
2. **Ownership Verification**: System verifies agent-student relationship through:
   - Application records (existing students)
   - Audit log (newly created students)
3. **Role-Based Access**: Only agents, operations, admin, and superadmin can upload for others
4. **Student Privacy**: Students can only upload for themselves

## Performance Impact

- **Minimal**: Only one additional database query (audit log lookup) when no application exists
- **Optimized**: Application check happens first (most common case)
- **Indexed**: Audit log queries use indexed fields (user, action, details.createdUserId)

## Conclusion

This fix resolves the issue where agents couldn't upload documents for newly created students. The solution maintains security while providing a better user experience by allowing immediate document uploads after student creation.

**Status**: ✅ Fixed - Backend issue resolved, no frontend changes needed
