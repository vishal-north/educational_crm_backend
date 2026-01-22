# Enhanced Student Registration API

## Overview
This document describes the enhanced student registration functionality that has been implemented.

## New API Endpoints

### 1. Enhanced Student Self-Registration
**Endpoint:** `POST /api/auth/register/student`
**Purpose:** Allow students to register with comprehensive profile information
**Authentication:** None required

**Request Body:**
```json
{
  "firstName": "Daniel",
  "lastName": "Wheeler", 
  "email": "daniel@gmail.com",
  "password": "Daniel@12345",
  "role": "student",
  "phone": "1526352547",
  "dateOfBirth": "1992-06-08",
  "gender": "male",
  "nationality": "Norway",
  "address": {
    "street": "123 Main Street",
    "city": "Oslo",
    "state": "Oslo",
    "postalCode": "142536",
    "country": "Norway"
  },
  "academicInfo": {
    "currentEducationLevel": "Associate Degree",
    "institution": "University of Oslo",
    "fieldOfStudy": "Computer Science",
    "graduationYear": "2020",
    "gpa": "3.5",
    "englishProficiency": "PTE"
  },
  "studyPreferences": {
    "interestedPrograms": ["Business Administration", "Law", "Psychology", "Economics"],
    "preferredCountries": ["Canada", "Netherlands", "Norway"],
    "studyLevel": "masters",
    "intakePreference": "spring",
    "budgetRange": "50k-75k"
  },
  "emergencyContact": {
    "name": "John Wheeler",
    "phone": "1425369875",
    "relation": "guardian"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Student registered successfully",
  "data": {
    "user": {
      "_id": "...",
      "firstName": "Daniel",
      "lastName": "Wheeler",
      "name": "Daniel Wheeler",
      "email": "daniel@gmail.com",
      "role": "student",
      "profile": {
        "phone": "1526352547",
        "dateOfBirth": "1992-06-08T00:00:00.000Z",
        "gender": "male",
        "nationality": "Norway",
        "address": {
          "street": "123 Main Street",
          "city": "Oslo",
          "state": "Oslo",
          "postalCode": "142536",
          "country": "Norway"
        },
        "academicInfo": {
          "currentEducationLevel": "Associate Degree",
          "institution": "University of Oslo",
          "fieldOfStudy": "Computer Science",
          "graduationYear": "2020",
          "gpa": "3.5",
          "englishProficiency": "PTE"
        },
        "studyPreferences": {
          "interestedPrograms": ["Business Administration", "Law", "Psychology", "Economics"],
          "preferredCountries": ["Canada", "Netherlands", "Norway"],
          "studyLevel": "masters",
          "intakePreference": "spring",
          "budgetRange": "50k-75k"
        },
        "emergencyContact": {
          "name": "John Wheeler",
          "phone": "1425369875",
          "relation": "guardian"
        },
        "documentStatus": {
          "passport": { "uploaded": false },
          "academicTranscript": { "uploaded": false },
          "englishCertificate": { "uploaded": false },
          "recommendationLetter": { "uploaded": false },
          "personalStatement": { "uploaded": false }
        }
      },
      "isActive": true,
      "isApproved": true,
      "createdAt": "..."
    }
  }
}
```

### 2. Agent-Assisted Student Registration
**Endpoint:** `POST /api/users/students`
**Purpose:** Allow agents to register students with complete profile information
**Authentication:** Required (Agent role or higher)

**Request Body:** Same as enhanced student registration above

**Response:** Same as enhanced student registration above, with additional field:
```json
{
  "data": {
    "user": {
      // ... same fields as above
      "createdByAgent": "agent_user_id"
    }
  }
}
```

### 3. Document Status Endpoint
**Endpoint:** `GET /api/users/:id/documents/status`
**Purpose:** Get document upload status for a user
**Authentication:** Required
**Authorization:** 
- Students can view their own status
- Agents can view status for any student
- Admins can view status for any user

**Response:**
```json
{
  "success": true,
  "data": {
    "documentStatus": {
      "userId": "...",
      "userName": "John Doe",
      "userEmail": "john.doe@example.com",
      "documents": {
        "passport": {
          "uploaded": false,
          "documentId": null,
          "uploadedAt": null
        },
        "academicTranscript": {
          "uploaded": true,
          "documentId": "60f1b2b3c4d5e6f7a8b9c0d2",
          "uploadedAt": "2023-01-15T10:30:00.000Z"
        },
        "englishCertificate": { "uploaded": false },
        "recommendationLetter": { "uploaded": false },
        "personalStatement": { "uploaded": false }
      },
      "summary": {
        "uploaded": 1,
        "total": 5,
        "pending": ["passport", "englishCertificate", "recommendationLetter", "personalStatement"],
        "completionPercentage": 20
      }
    }
  }
}
```

## Enhanced User Model

The User model has been extended with comprehensive profile fields:

### Personal Information
- `dateOfBirth`: Date
- `phone`: String (phone number)
- `gender`: String (enum: 'male', 'female', 'other')
- `nationality`: String

### Address Information (nested object)
- `address.street`: String
- `address.city`: String  
- `address.state`: String
- `address.postalCode`: String
- `address.country`: String

### Academic Information (nested object)
- `academicInfo.currentEducationLevel`: String
- `academicInfo.institution`: String
- `academicInfo.fieldOfStudy`: String
- `academicInfo.graduationYear`: String
- `academicInfo.gpa`: String
- `academicInfo.englishProficiency`: String

### Study Preferences (nested object)
- `studyPreferences.interestedPrograms`: Array of Strings
- `studyPreferences.preferredCountries`: Array of Strings
- `studyPreferences.studyLevel`: String
- `studyPreferences.intakePreference`: String
- `studyPreferences.budgetRange`: String

### Emergency Contact (nested object)
- `emergencyContact.name`: String
- `emergencyContact.phone`: String
- `emergencyContact.relation`: String

### Document Status Tracking
- `documentStatus`: Object containing status for each document type:
  - `passport`: { uploaded: Boolean, documentId: ObjectId, uploadedAt: Date }
  - `academicTranscript`: { uploaded: Boolean, documentId: ObjectId, uploadedAt: Date }
  - `englishCertificate`: { uploaded: Boolean, documentId: ObjectId, uploadedAt: Date }
  - `recommendationLetter`: { uploaded: Boolean, documentId: ObjectId, uploadedAt: Date }
  - `personalStatement`: { uploaded: Boolean, documentId: ObjectId, uploadedAt: Date }

## New User Model Methods

### `getDocumentStatus()`
Returns the document status object for the user, initializing it if not present.

### `updateDocumentStatus(documentType, documentId)`
Updates the status of a specific document type when uploaded.

### `getProfileCompleteness()`
Returns a percentage (0-100) indicating how complete the user's profile is.

## Validation

All extended profile fields are optional and validated according to:
- **Email**: Valid email format
- **Phone**: Valid phone number format with international support
- **Dates**: Valid ISO date format
- **GPA**: 0.0 to 4.0 range
- **Graduation Year**: 1900 to current year + 10
- **English Level**: Must be one of the enum values
- **Field Lengths**: Appropriate maximum lengths for all string fields

## Backward Compatibility

- Existing simple registration (`POST /api/auth/register`) continues to work unchanged
- Existing user profiles work without requiring migration
- All extended profile fields are optional
- Document status is automatically initialized for all users

## Security Features

- Input sanitization for all fields
- Password strength validation maintained
- Rate limiting on registration endpoints
- Audit logging for agent-assisted registrations
- Role-based access control for document status viewing

## Usage Examples

### Frontend Integration
The frontend can now send comprehensive student data during registration:

```javascript
// Enhanced student registration
const registrationData = {
  firstName: 'Jane',
  lastName: 'Smith',
  email: 'jane.smith@example.com', 
  password: 'SecurePass123!',
  dateOfBirth: '1998-05-15T00:00:00.000Z',
  phoneNumber: '+1987654321',
  nationality: 'Canadian',
  country: countryId,
  address: '456 Oak Avenue',
  city: 'Toronto',
  postalCode: 'M5V 3A8',
  highSchool: 'Toronto High School',
  graduationYear: 2016,
  gpa: 3.8,
  intendedMajor: 'Engineering',
  englishLevel: 'Native',
  lastInstitutionAttended: 'University of Toronto'
};

const response = await fetch('/api/auth/register/student', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(registrationData)
});
```

### Document Status Check
```javascript
// Check document status for a student
const response = await fetch(`/api/users/${studentId}/documents/status`, {
  headers: { 'Authorization': `Bearer ${token}` }
});

const { documentStatus } = response.data;
console.log(`Profile ${documentStatus.summary.completionPercentage}% complete`);
console.log(`Pending documents: ${documentStatus.summary.pending.join(', ')}`);
```

This implementation provides a comprehensive student registration system while maintaining full backward compatibility with existing functionality.