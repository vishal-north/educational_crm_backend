# Testing Document Verification Feature

## Prerequisites
1. Server running on port 5000
2. Operations user logged in (or manager/admin/superadmin)
3. Student with uploaded documents

## Test Scenario

### Step 1: Get Student Document Status
```bash
# Get current status
curl -X GET http://localhost:5000/api/documents/student/69688bb4c8b20f4b256e6176/status \
  -H "Authorization: Bearer <operations_token>"
```

**Expected Response:**
- All documents show `isVerified: false`
- `verifiedDocuments: 0`

### Step 2: Verify a Document
```bash
# Verify passport
curl -X PATCH http://localhost:5000/api/documents/student/69688bb4c8b20f4b256e6176/verify/passport \
  -H "Authorization: Bearer <operations_token>"
```

**Expected Response:**
```json
{
  "success": true,
  "message": "passport verified successfully",
  "data": {
    "uploaded": true,
    "uploadedAt": "...",
    "documentId": "...",
    "isVerified": true,
    "verifiedBy": "<operations_user_id>",
    "verifiedAt": "<current_timestamp>"
  }
}
```

### Step 3: Verify Multiple Documents
```bash
# Verify academic transcript
curl -X PATCH http://localhost:5000/api/documents/student/69688bb4c8b20f4b256e6176/verify/academicTranscript \
  -H "Authorization: Bearer <operations_token>"

# Verify english certificate
curl -X PATCH http://localhost:5000/api/documents/student/69688bb4c8b20f4b256e6176/verify/englishCertificate \
  -H "Authorization: Bearer <operations_token>"
```

### Step 4: Check Updated Status
```bash
# Get status again
curl -X GET http://localhost:5000/api/documents/student/69688bb4c8b20f4b256e6176/status \
  -H "Authorization: Bearer <operations_token>"
```

**Expected Response:**
- Verified documents show `isVerified: true`
- `verifiedDocuments: 3` (passport, academicTranscript, englishCertificate)
- Each verified document has `verifiedBy` and `verifiedAt` fields

### Step 5: Unverify a Document
```bash
# Unverify passport
curl -X PATCH http://localhost:5000/api/documents/student/69688bb4c8b20f4b256e6176/unverify/passport \
  -H "Authorization: Bearer <operations_token>"
```

**Expected Response:**
```json
{
  "success": true,
  "message": "passport unverified successfully",
  "data": {
    "uploaded": true,
    "uploadedAt": "...",
    "documentId": "...",
    "isVerified": false
  }
}
```

### Step 6: Test Authorization
```bash
# Try to verify as student (should fail)
curl -X PATCH http://localhost:5000/api/documents/student/69688bb4c8b20f4b256e6176/verify/passport \
  -H "Authorization: Bearer <student_token>"
```

**Expected Response:**
```json
{
  "success": false,
  "error": {
    "type": "AuthorizationError",
    "message": "Access denied. Required roles: operations, manager, admin, superadmin"
  }
}
```

```bash
# Try to verify as agent (should fail)
curl -X PATCH http://localhost:5000/api/documents/student/69688bb4c8b20f4b256e6176/verify/passport \
  -H "Authorization: Bearer <agent_token>"
```

**Expected Response:**
```json
{
  "success": false,
  "error": {
    "type": "AuthorizationError",
    "message": "Access denied. Required roles: operations, manager, admin, superadmin"
  }
}
```

### Step 7: Test Error Cases
```bash
# Try to verify non-existent document type
curl -X PATCH http://localhost:5000/api/documents/student/69688bb4c8b20f4b256e6176/verify/invalidType \
  -H "Authorization: Bearer <operations_token>"
```

**Expected Response:**
```json
{
  "success": false,
  "error": {
    "type": "ValidationError",
    "message": "Document type not found"
  }
}
```

```bash
# Try to verify document that hasn't been uploaded
# (assuming personalStatement is not uploaded)
curl -X PATCH http://localhost:5000/api/documents/student/69688bb4c8b20f4b256e6176/verify/personalStatement \
  -H "Authorization: Bearer <operations_token>"
```

**Expected Response:**
```json
{
  "success": false,
  "error": {
    "type": "ValidationError",
    "message": "Document has not been uploaded yet"
  }
}
```

## Verification Checklist
- [ ] Operations users can verify documents
- [ ] Manager/Admin/Superadmin users can verify documents
- [ ] Students cannot verify documents
- [ ] Agents cannot verify documents
- [ ] Verification status is saved correctly
- [ ] Verification includes verifier ID and timestamp
- [ ] Unverification removes verification status
- [ ] Document status endpoint shows verification info
- [ ] Verified document count is accurate
- [ ] Audit logs record verification actions
- [ ] Cannot verify non-existent document types
- [ ] Cannot verify documents that haven't been uploaded

## Database Verification
Check MongoDB to verify the data is saved correctly:

```javascript
// In MongoDB shell or Compass
db.users.findOne(
  { _id: ObjectId("69688bb4c8b20f4b256e6176") },
  { "profile.documentStatus": 1 }
)
```

**Expected Structure:**
```json
{
  "profile": {
    "documentStatus": {
      "passport": {
        "uploaded": true,
        "documentId": ObjectId("..."),
        "uploadedAt": ISODate("..."),
        "isVerified": true,
        "verifiedBy": ObjectId("..."),
        "verifiedAt": ISODate("...")
      }
    }
  }
}
```

## Audit Log Verification
```javascript
// Check audit logs
db.auditlogs.find({
  action: "UPDATE",
  "details.action": { $in: ["verify", "unverify"] }
}).sort({ createdAt: -1 })
```

**Expected Fields:**
- `user`: Operations user ID
- `action`: "UPDATE"
- `resourceType`: "DOCUMENT"
- `details.action`: "verify" or "unverify"
- `details.documentType`: Document type verified
- `details.userId`: Student ID
- `details.userName`: Student name
