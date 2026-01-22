# Document Verification Feature

## Overview
Added document verification functionality for operations users to verify student documents. This feature allows operations staff and above to mark documents as verified after review.

## Changes Made

### 1. User Model (`src/models/User.js`)
Added verification fields to document status:
- `isVerified`: Boolean flag (default: false)
- `verifiedBy`: Reference to User who verified the document
- `verifiedAt`: Timestamp of verification

Added methods:
- `verifyDocument(documentType, verifierId)`: Mark document as verified
- `unverifyDocument(documentType)`: Remove verification status

### 2. Document Service (`src/services/documentService.js`)
Added functions:
- `verifyStudentDocument(userId, documentType, currentUser, req)`: Verify a student document
- `unverifyStudentDocument(userId, documentType, currentUser, req)`: Unverify a student document

Updated `getStudentDocumentStatus()` to include verification info in response:
- `isVerified`: Boolean
- `verifiedBy`: User ID who verified
- `verifiedAt`: Timestamp
- `verifiedDocuments`: Count of verified documents

### 3. Document Controller (`src/controllers/documentController.js`)
Added endpoints:
- `verifyStudentDocument`: Handle verification requests
- `unverifyStudentDocument`: Handle unverification requests

### 4. Document Routes (`src/routes/documents.js`)
Added routes:
- `PATCH /api/documents/student/:userId/verify/:documentType` - Verify document
- `PATCH /api/documents/student/:userId/unverify/:documentType` - Unverify document

Both routes require `operations`, `manager`, `admin`, or `superadmin` role.

## API Usage

### Verify Document
```bash
PATCH /api/documents/student/{userId}/verify/{documentType}
Authorization: Bearer <token>

# Example
PATCH /api/documents/student/69688bb4c8b20f4b256e6176/verify/passport
```

**Response:**
```json
{
  "success": true,
  "message": "passport verified successfully",
  "data": {
    "uploaded": true,
    "uploadedAt": "2026-01-15T06:39:48.442Z",
    "documentId": "69688bb4c8b20f4b256e6181",
    "isVerified": true,
    "verifiedBy": "6965eff839c771efe2553e48",
    "verifiedAt": "2026-01-15T08:00:00.000Z"
  }
}
```

### Unverify Document
```bash
PATCH /api/documents/student/{userId}/unverify/{documentType}
Authorization: Bearer <token>

# Example
PATCH /api/documents/student/69688bb4c8b20f4b256e6176/unverify/passport
```

### Get Document Status (Updated)
```bash
GET /api/documents/student/{userId}/status
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "Student document status retrieved successfully",
  "data": {
    "userId": "69688bb4c8b20f4b256e6176",
    "userName": "eliza dwayne",
    "documentStatus": {
      "passport": {
        "uploaded": true,
        "uploadedAt": "2026-01-15T06:39:48.442Z",
        "fileName": "passport.pdf",
        "documentId": "69688bb4c8b20f4b256e6181",
        "isVerified": true,
        "verifiedBy": "6965eff839c771efe2553e48",
        "verifiedAt": "2026-01-15T08:00:00.000Z"
      },
      "academicTranscript": {
        "uploaded": true,
        "uploadedAt": "2026-01-15T06:39:48.547Z",
        "fileName": "transcript.pdf",
        "documentId": "69688bb4c8b20f4b256e618d",
        "isVerified": false
      }
    },
    "totalDocuments": 5,
    "uploadedDocuments": 2,
    "verifiedDocuments": 1
  }
}
```

## Document Types
- `passport`
- `academicTranscript`
- `englishCertificate`
- `recommendationLetter`
- `personalStatement`

## Authorization
- **Verify/Unverify**: Only `operations`, `manager`, `admin`, `superadmin`
- **View Status**: `student` (own), `agent` (their students), `operations+` (all)

## Audit Logging
All verification actions are logged with:
- Action: `UPDATE`
- Resource Type: `DOCUMENT`
- Details: action (verify/unverify), documentType, userId, userName

## Commission Flow (Answered Questions)

### Q1: Does `createdBy` field exist in DB when agent creates student?
**Answer**: No, due to Mongoose caching issues. The system uses audit logs as the source of truth instead.

### Q2: Does agent receive commission when student's application is approved?
**Answer**: Yes! Commission is automatically created when:
- Application status changes to `'approved'`
- Application has an associated agent
- Commission doesn't already exist for that application

**Implementation**: `createCommissionForApplication()` in `src/services/applicationService.js` (lines 227-253)

**Commission Calculation**:
- 5% of course fees OR minimum $100 (whichever is higher)
- Status: `'pending'` (can be changed to `'paid'` later)

### Q3: Which roles can approve applications?
**Answer**: Only these roles can update application status (including approval):
- `operations`
- `manager`
- `admin`
- `superadmin`

**Implementation**: Check in `updateApplicationStatus()` at line 218-220 of `src/services/applicationService.js`

## Notes
- Document verification is independent of document upload
- Documents must be uploaded before they can be verified
- Verification can be removed (unverified) if needed
- All verification actions are logged in audit logs
- Frontend should display verification status to operations users
