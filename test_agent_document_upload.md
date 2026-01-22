# Testing Agent Document Upload for Newly Created Students

## Issue
When an agent creates a new student and tries to upload documents, the upload fails because there's no application relationship between the agent and student yet.

## Solution
Modified the authorization logic in `documentService.js` to allow agents to upload documents for students they created, even without an application relationship. The system checks the audit log to verify if the agent created the student.

## Testing Steps

### Step 1: Agent Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "agent@example.com",
    "password": "your_password"
  }'
```

Save the JWT token from the response.

### Step 2: Agent Creates a New Student
```bash
curl -X POST http://localhost:5000/api/users/students \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <AGENT_JWT_TOKEN>" \
  -d '{
    "firstName": "Test",
    "lastName": "Student",
    "email": "teststudent@example.com",
    "password": "TestPass123!",
    "phone": "1234567890",
    "dateOfBirth": "2000-01-01",
    "nationality": "USA",
    "address": {
      "street": "123 Main St",
      "city": "New York",
      "state": "NY",
      "postalCode": "10001",
      "country": "USA"
    },
    "academicInfo": {
      "currentEducationLevel": "High School",
      "institution": "Test High School",
      "graduationYear": "2020",
      "gpa": "3.5"
    }
  }'
```

Save the student's `_id` from the response.

### Step 3: Agent Uploads Document for the New Student
```bash
curl -X POST http://localhost:5000/api/documents/student/upload/passport \
  -H "Authorization: Bearer <AGENT_JWT_TOKEN>" \
  -F "document=@/path/to/passport.pdf" \
  -F "userId=<STUDENT_ID>"
```

**Expected Result**: Document should upload successfully and the response should show:
```json
{
  "success": true,
  "message": "Student document uploaded successfully",
  "data": {
    "document": {
      "_id": "...",
      "fileName": "passport.pdf",
      "documentType": "passport",
      ...
    },
    "documentStatus": {
      "passport": {
        "uploaded": true,
        "documentId": "...",
        "uploadedAt": "..."
      },
      ...
    },
    "message": "passport uploaded successfully and profile updated"
  }
}
```

### Step 4: Verify Document Status
```bash
curl -X GET http://localhost:5000/api/documents/student/<STUDENT_ID>/status \
  -H "Authorization: Bearer <AGENT_JWT_TOKEN>"
```

**Expected Result**: Should show passport as uploaded:
```json
{
  "success": true,
  "data": {
    "documentStatus": {
      "passport": {
        "uploaded": true,
        "uploadedAt": "...",
        "fileName": "passport.pdf",
        "documentId": "..."
      },
      ...
    },
    "uploadedDocuments": 1
  }
}
```

### Step 5: Upload Additional Documents
```bash
# Upload academic transcript
curl -X POST http://localhost:5000/api/documents/student/upload/academicTranscript \
  -H "Authorization: Bearer <AGENT_JWT_TOKEN>" \
  -F "document=@/path/to/transcript.pdf" \
  -F "userId=<STUDENT_ID>"

# Upload English certificate
curl -X POST http://localhost:5000/api/documents/student/upload/englishCertificate \
  -H "Authorization: Bearer <AGENT_JWT_TOKEN>" \
  -F "document=@/path/to/ielts.pdf" \
  -F "userId=<STUDENT_ID>"
```

### Step 6: Verify All Documents
```bash
curl -X GET http://localhost:5000/api/documents/user/<STUDENT_ID> \
  -H "Authorization: Bearer <AGENT_JWT_TOKEN>"
```

## Code Changes Made

### File: `src/services/documentService.js`

Updated four functions to check if agent created the student:

1. **uploadDocument** (line ~42-60)
2. **uploadStudentDocument** (line ~165-180)
3. **getDocumentsByUser** (line ~250-270)
4. **getStudentDocumentStatus** (line ~405-420)

### Authorization Logic
```javascript
if (userRole === 'agent') {
  // Check if agent has an application with this student
  const hasApplication = await Application.findOne({
    student: userId,
    agent: currentUser._id
  });
  
  // If no application exists, check if the agent created this student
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

## How It Works

1. When an agent creates a student via `POST /api/users/students`, an audit log entry is created with:
   - `user`: agent's ID
   - `action`: 'USER_CREATED'
   - `details.createdUserId`: new student's ID
   - `details.createdByAgent`: true

2. When the agent tries to upload a document, the system:
   - First checks if there's an application relationship
   - If not, checks the audit log to see if the agent created this student
   - If either condition is true, the upload is allowed

3. This allows agents to upload documents immediately after creating a student, without needing to create an application first.

## Frontend Integration

The frontend doesn't need any changes. The workflow remains the same:

1. Agent creates student → Gets student ID
2. Agent uploads documents → Uses student ID in request
3. Documents are uploaded and status is updated automatically

## Error Scenarios

### Scenario 1: Agent tries to upload for a student they didn't create and have no application with
```bash
curl -X POST http://localhost:5000/api/documents/student/upload/passport \
  -H "Authorization: Bearer <AGENT_JWT_TOKEN>" \
  -F "document=@passport.pdf" \
  -F "userId=<UNRELATED_STUDENT_ID>"
```

**Expected Error**:
```json
{
  "success": false,
  "error": {
    "type": "AuthorizationError",
    "message": "Agents can only upload documents for their students"
  }
}
```

### Scenario 2: Student tries to upload for another student
```bash
curl -X POST http://localhost:5000/api/documents/student/upload/passport \
  -H "Authorization: Bearer <STUDENT_JWT_TOKEN>" \
  -F "document=@passport.pdf" \
  -F "userId=<OTHER_STUDENT_ID>"
```

**Expected Error**:
```json
{
  "success": false,
  "error": {
    "type": "AuthorizationError",
    "message": "Students can only upload documents for themselves"
  }
}
```

## Database Verification

To verify the document status is correctly updated in the database:

```javascript
// Connect to MongoDB
use educational_crm

// Find the student
db.users.findOne({ email: "teststudent@example.com" })

// Check the profile.documentStatus field
// Should show:
{
  "profile": {
    "documentStatus": {
      "passport": {
        "uploaded": true,
        "documentId": ObjectId("..."),
        "uploadedAt": ISODate("...")
      },
      "academicTranscript": {
        "uploaded": false
      },
      ...
    }
  }
}
```

## Summary

The issue was that agents couldn't upload documents for newly created students because the authorization check only looked for application relationships. The fix adds an additional check to see if the agent created the student by querying the audit log. This allows agents to upload documents immediately after creating a student, which is the expected workflow.
