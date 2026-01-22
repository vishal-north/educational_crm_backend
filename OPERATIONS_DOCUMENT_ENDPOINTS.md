# Operations Document Verification Endpoints

## Overview
Complete guide for operations users to view, verify, and manage student documents.

---

## 1. Get All Pending Documents for Verification

**Endpoint:** `GET /api/documents/pending`

**Authorization:** Operations, Manager, Admin, Superadmin

**Description:** Get all documents that have been uploaded but not yet verified.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 100)
- `documentType` (optional): Filter by document type
  - `passport`
  - `academicTranscript`
  - `englishCertificate`
  - `recommendationLetter`
  - `personalStatement`

**Example Requests:**
```bash
# Get all pending documents
GET /api/documents/pending?page=1&limit=50

# Filter by document type
GET /api/documents/pending?documentType=passport&limit=20

# Get pending passports
GET /api/documents/pending?documentType=passport&page=1&limit=10
```

**Response:**
```json
{
  "success": true,
  "message": "Pending documents retrieved successfully",
  "data": {
    "documents": [
      {
        "_id": "doc123",
        "documentType": "passport",
        "fileName": "passport.pdf",
        "filePath": "uploads/passport_123.pdf",
        "uploadedAt": "2024-01-15T10:00:00.000Z",
        "user": {
          "_id": "user123",
          "name": "John Doe",
          "email": "john@example.com"
        },
        "application": {
          "_id": "app123",
          "status": "pending"
        },
        "isVerified": false,
        "createdAt": "2024-01-15T10:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 25,
      "pages": 1
    }
  }
}
```

---

## 2. Get Student Document Status

**Endpoint:** `GET /api/documents/student/:userId/status`

**Authorization:** Student (own), Agent (their students), Operations+

**Description:** Get detailed status of all documents for a specific student, including verification status.

**Example Request:**
```bash
GET /api/documents/student/69688bb4c8b20f4b256e6176/status
```

**Response:**
```json
{
  "success": true,
  "message": "Student document status retrieved successfully",
  "data": {
    "userId": "69688bb4c8b20f4b256e6176",
    "userName": "John Doe",
    "documentStatus": {
      "passport": {
        "uploaded": true,
        "uploadedAt": "2024-01-15T10:00:00.000Z",
        "fileName": "passport.pdf",
        "documentId": "doc123",
        "isVerified": false,
        "verifiedBy": null,
        "verifiedAt": null
      },
      "academicTranscript": {
        "uploaded": true,
        "uploadedAt": "2024-01-15T10:05:00.000Z",
        "fileName": "transcript.pdf",
        "documentId": "doc124",
        "isVerified": true,
        "verifiedBy": "ops123",
        "verifiedAt": "2024-01-15T11:00:00.000Z"
      },
      "englishCertificate": {
        "uploaded": false,
        "uploadedAt": null,
        "fileName": null,
        "documentId": null,
        "isVerified": false,
        "verifiedBy": null,
        "verifiedAt": null
      },
      "recommendationLetter": {
        "uploaded": true,
        "uploadedAt": "2024-01-15T10:10:00.000Z",
        "fileName": "recommendation.pdf",
        "documentId": "doc125",
        "isVerified": false,
        "verifiedBy": null,
        "verifiedAt": null
      },
      "personalStatement": {
        "uploaded": true,
        "uploadedAt": "2024-01-15T10:15:00.000Z",
        "fileName": "statement.pdf",
        "documentId": "doc126",
        "isVerified": false,
        "verifiedBy": null,
        "verifiedAt": null
      }
    },
    "totalDocuments": 5,
    "uploadedDocuments": 4,
    "verifiedDocuments": 1
  }
}
```

---

## 3. Get Documents by User ID

**Endpoint:** `GET /api/documents/user/:userId`

**Authorization:** Student (own), Agent (their students), Operations+

**Description:** Get all documents uploaded by a specific user.

**Example Request:**
```bash
GET /api/documents/user/69688bb4c8b20f4b256e6176
```

**Response:**
```json
{
  "success": true,
  "message": "User documents retrieved successfully",
  "data": [
    {
      "_id": "doc123",
      "user": {
        "_id": "user123",
        "name": "John Doe",
        "email": "john@example.com"
      },
      "fileName": "passport.pdf",
      "filePath": "uploads/passport_123.pdf",
      "documentType": "passport",
      "application": {
        "_id": "app123",
        "status": "pending",
        "course": {
          "name": "Computer Science"
        }
      },
      "createdAt": "2024-01-15T10:00:00.000Z",
      "updatedAt": "2024-01-15T10:00:00.000Z"
    }
  ]
}
```

---

## 4. Get Single Document Details

**Endpoint:** `GET /api/documents/:id`

**Authorization:** Student (own), Agent (their students), Operations+

**Description:** Get detailed information about a specific document.

**Example Request:**
```bash
GET /api/documents/69688bb4c8b20f4b256e6181
```

**Response:**
```json
{
  "success": true,
  "message": "Document retrieved successfully",
  "data": {
    "_id": "69688bb4c8b20f4b256e6181",
    "user": {
      "_id": "user123",
      "name": "John Doe",
      "email": "john@example.com"
    },
    "fileName": "passport.pdf",
    "filePath": "uploads/passport_123.pdf",
    "documentType": "passport",
    "application": {
      "_id": "app123",
      "status": "pending",
      "course": {
        "name": "Computer Science"
      }
    },
    "createdAt": "2024-01-15T10:00:00.000Z",
    "updatedAt": "2024-01-15T10:00:00.000Z"
  }
}
```

---

## 5. Download Document

**Endpoint:** `GET /api/documents/:id/download`

**Authorization:** Student (own), Agent (their students), Operations+

**Description:** Download the actual document file.

**Example Request:**
```bash
GET /api/documents/69688bb4c8b20f4b256e6181/download
```

**Response:** File download (PDF, DOC, image, etc.)

---

## 6. Verify Student Document

**Endpoint:** `PATCH /api/documents/student/:userId/verify/:documentType`

**Authorization:** Operations, Manager, Admin, Superadmin

**Description:** Mark a student's document as verified.

**Example Request:**
```bash
PATCH /api/documents/student/69688bb4c8b20f4b256e6176/verify/passport
```

**Response:**
```json
{
  "success": true,
  "message": "passport verified successfully",
  "data": {
    "uploaded": true,
    "uploadedAt": "2024-01-15T10:00:00.000Z",
    "documentId": "doc123",
    "isVerified": true,
    "verifiedBy": "6968b8123bab8b205afe8f5a",
    "verifiedAt": "2024-01-15T12:00:00.000Z"
  }
}
```

---

## 7. Unverify Student Document

**Endpoint:** `PATCH /api/documents/student/:userId/unverify/:documentType`

**Authorization:** Operations, Manager, Admin, Superadmin

**Description:** Remove verification status from a document.

**Example Request:**
```bash
PATCH /api/documents/student/69688bb4c8b20f4b256e6176/unverify/passport
```

**Response:**
```json
{
  "success": true,
  "message": "passport unverified successfully",
  "data": {
    "uploaded": true,
    "uploadedAt": "2024-01-15T10:00:00.000Z",
    "documentId": "doc123",
    "isVerified": false
  }
}
```

---

## Complete Workflow for Operations Users

### Step 1: Get All Pending Documents
```bash
curl -X GET "http://localhost:5000/api/documents/pending?limit=50" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Step 2: View Specific Student's Document Status
```bash
curl -X GET "http://localhost:5000/api/documents/student/USER_ID/status" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Step 3: Get Document Details
```bash
curl -X GET "http://localhost:5000/api/documents/DOCUMENT_ID" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Step 4: Download and Review Document
```bash
curl -X GET "http://localhost:5000/api/documents/DOCUMENT_ID/download" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  --output document.pdf
```

### Step 5: Verify Document
```bash
curl -X PATCH "http://localhost:5000/api/documents/student/USER_ID/verify/passport" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## Quick Reference

| Action | Endpoint | Method |
|--------|----------|--------|
| Get pending documents | `/api/documents/pending` | GET |
| Get student doc status | `/api/documents/student/:userId/status` | GET |
| Get user's documents | `/api/documents/user/:userId` | GET |
| Get document details | `/api/documents/:id` | GET |
| Download document | `/api/documents/:id/download` | GET |
| Verify document | `/api/documents/student/:userId/verify/:documentType` | PATCH |
| Unverify document | `/api/documents/student/:userId/unverify/:documentType` | PATCH |

---

## Document Types

Valid document types for verification:
- `passport`
- `academicTranscript`
- `englishCertificate`
- `recommendationLetter`
- `personalStatement`

---

## Testing with cURL

### Login as Operations User
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"operations@example.com","password":"operations123"}'
```

### Get Pending Documents
```bash
TOKEN="YOUR_ACCESS_TOKEN"

curl -X GET "http://localhost:5000/api/documents/pending?limit=50" \
  -H "Authorization: Bearer $TOKEN"
```

### View Student Document Status
```bash
STUDENT_ID="69688bb4c8b20f4b256e6176"

curl -X GET "http://localhost:5000/api/documents/student/$STUDENT_ID/status" \
  -H "Authorization: Bearer $TOKEN"
```

### Verify Passport
```bash
curl -X PATCH "http://localhost:5000/api/documents/student/$STUDENT_ID/verify/passport" \
  -H "Authorization: Bearer $TOKEN"
```

---

## Error Responses

### 401 Unauthorized
```json
{
  "success": false,
  "error": {
    "type": "AuthenticationError",
    "message": "Invalid or expired token"
  }
}
```

### 403 Forbidden
```json
{
  "success": false,
  "error": {
    "type": "AuthorizationError",
    "message": "Only operations staff and above can verify documents"
  }
}
```

### 404 Not Found
```json
{
  "success": false,
  "error": {
    "type": "NotFoundError",
    "message": "User not found"
  }
}
```

### 400 Validation Error
```json
{
  "success": false,
  "error": {
    "type": "ValidationError",
    "message": "Document has not been uploaded yet"
  }
}
```

---

## Notes

1. **Restart Server**: After adding the `/pending` endpoint, restart your server
2. **Valid IDs**: All user IDs and document IDs must be valid MongoDB ObjectIds (24 hex characters)
3. **Pagination**: Use pagination for large datasets to improve performance
4. **Filtering**: Use document type filters to focus on specific document categories
5. **Verification**: Only uploaded documents can be verified
6. **Audit Logs**: All verification actions are logged for audit purposes
