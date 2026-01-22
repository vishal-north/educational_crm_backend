# Document Verification Endpoints - Quick Summary

## ✅ What Was Added

Added the `/api/documents/pending` endpoint for operations users to view all documents awaiting verification.

## 📋 All Available Endpoints for Operations Users

### 1. **Get Pending Documents** (NEW!)
```
GET /api/documents/pending?limit=50&documentType=passport
```
- Returns all unverified documents
- Filter by document type
- Pagination support

### 2. **Get Student Document Status**
```
GET /api/documents/student/:userId/status
```
- Shows all 5 document types
- Verification status for each
- Upload and verification timestamps

### 3. **Get User's All Documents**
```
GET /api/documents/user/:userId
```
- All documents uploaded by a user
- Includes application details

### 4. **Get Single Document Details**
```
GET /api/documents/:id
```
- Detailed info about one document
- User and application details

### 5. **Download Document**
```
GET /api/documents/:id/download
```
- Download the actual file
- View/review the document

### 6. **Verify Document**
```
PATCH /api/documents/student/:userId/verify/:documentType
```
- Mark document as verified
- Records who verified and when

### 7. **Unverify Document**
```
PATCH /api/documents/student/:userId/unverify/:documentType
```
- Remove verification status
- If document needs re-review

## 🔄 Typical Workflow

```
1. GET /api/documents/pending
   ↓ (Get list of unverified documents)
   
2. GET /api/documents/student/:userId/status
   ↓ (Check all documents for this student)
   
3. GET /api/documents/:id
   ↓ (Get document details)
   
4. GET /api/documents/:id/download
   ↓ (Download and review the file)
   
5. PATCH /api/documents/student/:userId/verify/:documentType
   ✓ (Mark as verified)
```

## 🚀 Quick Test

```bash
# 1. Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"operations@example.com","password":"operations123"}'

# 2. Get pending documents
curl -X GET "http://localhost:5000/api/documents/pending?limit=50" \
  -H "Authorization: Bearer YOUR_TOKEN"

# 3. Get student status
curl -X GET "http://localhost:5000/api/documents/student/USER_ID/status" \
  -H "Authorization: Bearer YOUR_TOKEN"

# 4. Verify document
curl -X PATCH "http://localhost:5000/api/documents/student/USER_ID/verify/passport" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## ⚠️ Important

**RESTART YOUR SERVER** for the new `/pending` endpoint to work:
```bash
# Stop server (Ctrl+C)
npm start
```

## 📄 Files Modified

1. `src/services/documentService.js` - Added `getPendingDocuments()` function
2. `src/controllers/documentController.js` - Added `getPendingDocuments` controller
3. `src/routes/documents.js` - Added `GET /pending` route (BEFORE `/:id` route)

## 📚 Full Documentation

See `OPERATIONS_DOCUMENT_ENDPOINTS.md` for complete details with examples and responses.

## 🎯 Document Types

- `passport`
- `academicTranscript`
- `englishCertificate`
- `recommendationLetter`
- `personalStatement`

## ✨ Features

- ✅ Pagination support
- ✅ Filter by document type
- ✅ Shows student info
- ✅ Shows verification status
- ✅ Audit logging
- ✅ Role-based access (operations+)
