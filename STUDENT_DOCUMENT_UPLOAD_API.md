# Student Document Upload API

## Overview
This API allows students and agents to upload individual documents and automatically updates the student's profile document status in the database.

## Endpoint

### Upload Student Document
**POST** `/api/documents/student/upload/:documentType`

Uploads a single document for a student and automatically updates their profile's `documentStatus` field.

#### Authentication
- **Required**: Yes (JWT token)
- **Roles**: `student`, `agent`, `operations`, `admin`, `superadmin`

#### URL Parameters
- `documentType` (required): Type of document to upload
  - Valid values: `passport`, `academicTranscript`, `englishCertificate`, `recommendationLetter`, `personalStatement`

#### Request Body (multipart/form-data)
- `document` (required): File to upload (max 10MB)
  - Allowed types: `.pdf`, `.doc`, `.docx`, `.jpg`, `.jpeg`, `.png`, `.txt`
- `userId` (optional): Student's user ID
  - **For students**: Not required (uses authenticated user's ID)
  - **For agents**: Required to specify which student to upload for

## Authorization Rules
1. **Students**: Can only upload documents for themselves
2. **Agents**: Can upload documents for:
   - Students they have an application relationship with
   - Students they created (even without an application yet)
3. **Operations/Admin/Superadmin**: Can upload documents for any student

**Important Note for Agents**: When an agent creates a new student, they can immediately upload documents for that student without needing to create an application first. The system tracks the agent-student relationship through the audit log.

#### Response (Success - 201)
```json
{
  "success": true,
  "message": "Student document uploaded successfully",
  "data": {
    "document": {
      "_id": "document_id",
      "user": {
        "_id": "user_id",
        "name": "John Doe",
        "email": "john@example.com"
      },
      "fileName": "passport.pdf",
      "filePath": "uploads/passport_1234567890_passport.pdf",
      "documentType": "passport",
      "createdAt": "2026-01-15T10:00:00.000Z",
      "updatedAt": "2026-01-15T10:00:00.000Z"
    },
    "documentStatus": {
      "passport": {
        "uploaded": true,
        "documentId": "document_id",
        "uploadedAt": "2026-01-15T10:00:00.000Z"
      },
      "academicTranscript": {
        "uploaded": false
      },
      "englishCertificate": {
        "uploaded": false
      },
      "recommendationLetter": {
        "uploaded": false
      },
      "personalStatement": {
        "uploaded": false
      }
    },
    "message": "passport uploaded successfully and profile updated"
  }
}
```

#### Response (Error - 400)
```json
{
  "success": false,
  "error": {
    "type": "ValidationError",
    "message": "No file provided"
  }
}
```

#### Response (Error - 401)
```json
{
  "success": false,
  "error": {
    "type": "AuthorizationError",
    "message": "Students can only upload documents for themselves"
  }
}
```

## Usage Examples

### Example 1: Student Uploads Their Own Document

**Request:**
```bash
curl -X POST http://localhost:5000/api/documents/student/upload/passport \
  -H "Authorization: Bearer <student_jwt_token>" \
  -F "document=@/path/to/passport.pdf"
```

**What Happens:**
1. File is validated and saved to `uploads/passport_1234567890_passport.pdf`
2. Document record is created in the database
3. User's `profile.documentStatus.passport` is updated:
   - `uploaded: true`
   - `documentId: <document_id>`
   - `uploadedAt: <current_timestamp>`
4. Response includes the document details and updated status

### Example 2: Agent Uploads Document for a Student

**Request:**
```bash
curl -X POST http://localhost:5000/api/documents/student/upload/academicTranscript \
  -H "Authorization: Bearer <agent_jwt_token>" \
  -F "document=@/path/to/transcript.pdf" \
  -F "userId=677f1234567890abcdef1234"
```

**What Happens:**
1. System verifies agent has a relationship with the student (via applications)
2. File is saved with document type prefix: `academicTranscript_1234567890_transcript.pdf`
3. Document record is created linked to the student
4. Student's `profile.documentStatus.academicTranscript` is updated
5. Activity log records the agent's action

### Example 3: Upload Multiple Documents (Sequential)

```bash
# Upload passport
curl -X POST http://localhost:5000/api/documents/student/upload/passport \
  -H "Authorization: Bearer <token>" \
  -F "document=@passport.pdf"

# Upload academic transcript
curl -X POST http://localhost:5000/api/documents/student/upload/academicTranscript \
  -H "Authorization: Bearer <token>" \
  -F "document=@transcript.pdf"

# Upload English certificate
curl -X POST http://localhost:5000/api/documents/student/upload/englishCertificate \
  -H "Authorization: Bearer <token>" \
  -F "document=@ielts.pdf"
```

## Get Student Document Status

### Endpoint
**GET** `/api/documents/student/:userId/status`

Retrieves the document upload status for a student.

#### Response (Success - 200)
```json
{
  "success": true,
  "message": "Student document status retrieved successfully",
  "data": {
    "userId": "677f1234567890abcdef1234",
    "userName": "John Doe",
    "documentStatus": {
      "passport": {
        "uploaded": true,
        "uploadedAt": "2026-01-15T10:00:00.000Z",
        "fileName": "passport.pdf",
        "documentId": "document_id_1"
      },
      "academicTranscript": {
        "uploaded": true,
        "uploadedAt": "2026-01-15T10:05:00.000Z",
        "fileName": "transcript.pdf",
        "documentId": "document_id_2"
      },
      "englishCertificate": {
        "uploaded": false,
        "uploadedAt": null,
        "fileName": null,
        "documentId": null
      },
      "recommendationLetter": {
        "uploaded": false,
        "uploadedAt": null,
        "fileName": null,
        "documentId": null
      },
      "personalStatement": {
        "uploaded": false,
        "uploadedAt": null,
        "fileName": null,
        "documentId": null
      }
    },
    "totalDocuments": 5,
    "uploadedDocuments": 2
  }
}
```

## Frontend Integration Example

### React Component for Document Upload

```javascript
const DocumentUpload = ({ documentType, userId }) => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('document', file);
    
    // Only add userId if uploading for another user (agent scenario)
    if (userId) {
      formData.append('userId', userId);
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/documents/student/upload/${documentType}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: formData
        }
      );

      const result = await response.json();
      
      if (result.success) {
        setStatus(result.data.documentStatus);
        alert('Document uploaded successfully!');
      } else {
        alert(`Error: ${result.error.message}`);
      }
    } catch (error) {
      alert('Upload failed: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <input 
        type="file" 
        onChange={(e) => setFile(e.target.files[0])}
        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
      />
      <button onClick={handleUpload} disabled={!file || uploading}>
        {uploading ? 'Uploading...' : 'Upload'}
      </button>
      
      {status && (
        <div>
          <h3>Document Status</h3>
          <ul>
            {Object.entries(status).map(([type, info]) => (
              <li key={type}>
                {type}: {info.uploaded ? '✓ Uploaded' : '✗ Pending'}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
```

### Display Document Status in Profile

```javascript
const StudentProfile = ({ studentId }) => {
  const [documentStatus, setDocumentStatus] = useState(null);

  useEffect(() => {
    fetchDocumentStatus();
  }, [studentId]);

  const fetchDocumentStatus = async () => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/documents/student/${studentId}/status`,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        }
      );

      const result = await response.json();
      if (result.success) {
        setDocumentStatus(result.data);
      }
    } catch (error) {
      console.error('Failed to fetch document status:', error);
    }
  };

  if (!documentStatus) return <div>Loading...</div>;

  return (
    <div>
      <h2>Document Status</h2>
      <p>Uploaded: {documentStatus.uploadedDocuments} / {documentStatus.totalDocuments}</p>
      
      <div className="document-list">
        {Object.entries(documentStatus.documentStatus).map(([type, info]) => (
          <div key={type} className={info.uploaded ? 'uploaded' : 'pending'}>
            <h3>{type.replace(/([A-Z])/g, ' $1').trim()}</h3>
            {info.uploaded ? (
              <>
                <span>✓ Uploaded</span>
                <p>File: {info.fileName}</p>
                <p>Date: {new Date(info.uploadedAt).toLocaleDateString()}</p>
              </>
            ) : (
              <span>✗ Pending</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
```

## Database Schema Updates

### User Model - Document Status Structure
```javascript
profile: {
  documentStatus: {
    passport: {
      uploaded: Boolean,
      documentId: ObjectId (ref: 'Document'),
      uploadedAt: Date
    },
    academicTranscript: {
      uploaded: Boolean,
      documentId: ObjectId (ref: 'Document'),
      uploadedAt: Date
    },
    englishCertificate: {
      uploaded: Boolean,
      documentId: ObjectId (ref: 'Document'),
      uploadedAt: Date
    },
    recommendationLetter: {
      uploaded: Boolean,
      documentId: ObjectId (ref: 'Document'),
      uploadedAt: Date
    },
    personalStatement: {
      uploaded: Boolean,
      documentId: ObjectId (ref: 'Document'),
      uploadedAt: Date
    }
  }
}
```

## Key Features

1. **Automatic Status Update**: When a document is uploaded, the user's profile is automatically updated
2. **Role-Based Access**: Students upload for themselves, agents can upload for their students
3. **File Validation**: Only allowed file types and sizes are accepted
4. **Unique Filenames**: Files are saved with timestamps to prevent conflicts
5. **Activity Logging**: All uploads are logged for audit purposes
6. **Error Handling**: Comprehensive error messages for validation and authorization failures
7. **Cleanup on Failure**: If document creation fails, the uploaded file is automatically deleted

## Error Codes

- `400` - Validation error (no file, invalid file type, file too large)
- `401` - Authentication error (no token or invalid token)
- `403` - Authorization error (insufficient permissions)
- `404` - Not found (user or application not found)
- `500` - Server error

## Notes

- Maximum file size: 10MB
- Allowed file types: PDF, DOC, DOCX, JPG, JPEG, PNG, TXT
- Files are stored in the `uploads/` directory with unique names
- Document status is immediately reflected in the user's profile
- Agents must have an existing application relationship with the student to upload documents
