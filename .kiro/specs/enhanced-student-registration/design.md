# Design Document

## Overview

This design enhances the existing student registration system to support comprehensive student profiles with detailed personal, academic, and contact information. The solution maintains backward compatibility while adding new capabilities for both self-registration and agent-assisted registration with optional document uploads.

## Architecture

The enhanced registration system follows a layered architecture:

```mermaid
graph TB
    A[Frontend Registration Forms] --> B[API Gateway/Routes]
    B --> C[Validation Layer]
    C --> D[Controller Layer]
    D --> E[Service Layer]
    E --> F[Data Access Layer]
    F --> G[(MongoDB)]
    
    D --> H[Document Upload Service]
    H --> I[File Storage]
    
    E --> J[Notification Service]
    E --> K[Audit Logging]
```

## Components and Interfaces

### 1. Enhanced User Model

The User model will be extended to include comprehensive profile information:

```javascript
// Extended profile schema
profile: {
  // Personal Information
  dateOfBirth: Date,
  phoneNumber: String,
  nationality: String,
  country: ObjectId, // Reference to Country model
  address: String,
  city: String,
  postalCode: String,
  
  // Academic Information
  highSchool: String,
  graduationYear: Number,
  gpa: Number,
  intendedMajor: String,
  englishLevel: String, // Enum: ['Beginner', 'Intermediate', 'Advanced', 'Native']
  lastInstitutionAttended: String,
  
  // Agent-specific fields (existing)
  companyName: String,
  
  // Document tracking
  documents: {
    passport: { uploaded: Boolean, documentId: ObjectId },
    academicTranscript: { uploaded: Boolean, documentId: ObjectId },
    englishCertificate: { uploaded: Boolean, documentId: ObjectId },
    recommendationLetter: { uploaded: Boolean, documentId: ObjectId },
    personalStatement: { uploaded: Boolean, documentId: ObjectId }
  }
}
```

### 2. Registration API Endpoints

#### Enhanced Student Registration (Self-Registration)
- **Endpoint**: `POST /api/auth/register/student`
- **Purpose**: Allow students to register with comprehensive profile data
- **Authentication**: None required
- **Payload**: Extended registration data with optional fields

#### Agent-Assisted Student Registration
- **Endpoint**: `POST /api/users/students`
- **Purpose**: Allow agents to register students
- **Authentication**: Required (Agent role)
- **Payload**: Complete student profile data

#### Document Upload During Registration
- **Endpoint**: `POST /api/auth/register/student/documents`
- **Purpose**: Upload documents during or after registration
- **Authentication**: Optional (can be used during registration flow)
- **Payload**: Multipart form data with document files

### 3. Validation Schema

Enhanced validation schemas will support:
- **Required Fields**: firstName, lastName, email, password
- **Optional Personal Fields**: All extended profile fields
- **Document Validation**: File type, size, and security checks
- **Backward Compatibility**: Existing simple registration continues to work

### 4. Document Management Integration

The document upload system will be integrated with registration:
- Documents can be uploaded during registration or afterward
- Document status tracking for each user
- Secure file storage with proper access controls
- Document type validation and metadata storage

## Data Models

### Enhanced User Profile Structure

```javascript
{
  // Existing required fields
  firstName: String (required),
  lastName: String (required),
  email: String (required, unique),
  password: String (required),
  role: ObjectId (required),
  
  // Enhanced profile with all optional fields
  profile: {
    // Personal Information
    dateOfBirth: Date,
    phoneNumber: String,
    nationality: String,
    country: ObjectId, // Reference to Country
    address: String,
    city: String,
    postalCode: String,
    
    // Academic Information
    highSchool: String,
    graduationYear: Number, // Year (e.g., 2023)
    gpa: Number, // 0.0 to 4.0 scale
    intendedMajor: String,
    englishLevel: String, // Enum values
    lastInstitutionAttended: String,
    
    // Document Status Tracking
    documentStatus: {
      passport: { uploaded: Boolean, documentId: ObjectId, uploadedAt: Date },
      academicTranscript: { uploaded: Boolean, documentId: ObjectId, uploadedAt: Date },
      englishCertificate: { uploaded: Boolean, documentId: ObjectId, uploadedAt: Date },
      recommendationLetter: { uploaded: Boolean, documentId: ObjectId, uploadedAt: Date },
      personalStatement: { uploaded: Boolean, documentId: ObjectId, uploadedAt: Date }
    }
  }
}
```

### Document Model Enhancement

The existing Document model will be enhanced to support registration documents:

```javascript
{
  user: ObjectId (required),
  application: ObjectId (optional), // Existing field
  fileName: String (required),
  filePath: String (required),
  documentType: String, // Enhanced with specific types
  category: String, // New: 'registration', 'application', etc.
  uploadedBy: ObjectId, // New: Track who uploaded (student or agent)
  uploadedAt: Date,
  status: String // New: 'pending', 'approved', 'rejected'
}
```

## Error Handling

### Registration Error Scenarios

1. **Validation Errors**: Invalid email, weak password, invalid data formats
2. **Duplicate Registration**: Email already exists
3. **Document Upload Errors**: Invalid file type, file too large, upload failure
4. **Authorization Errors**: Agent attempting unauthorized actions
5. **System Errors**: Database connection issues, file system errors

### Error Response Format

```javascript
{
  success: false,
  error: {
    type: "ValidationError" | "ConflictError" | "AuthorizationError" | "SystemError",
    message: "Human-readable error message",
    details: [
      {
        field: "fieldName",
        message: "Specific field error"
      }
    ]
  }
}
```

## Testing Strategy

### Unit Tests
- Validation schema tests for all new fields
- Service layer tests for registration logic
- Document upload functionality tests
- Error handling tests for various scenarios

### Property-Based Tests
Property-based tests will validate universal properties across the registration system using a suitable JavaScript property testing library (fast-check).

Each property test will run a minimum of 100 iterations and be tagged with the format:
**Feature: enhanced-student-registration, Property {number}: {property_text}**

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Basic Registration Success
*For any* valid basic registration data (firstName, lastName, email, password, role), the Registration_System should successfully create a user account with the provided information.
**Validates: Requirements 1.1**

### Property 2: Extended Profile Data Storage
*For any* valid extended profile information provided during registration, the Registration_System should store all provided fields correctly in the user's profile.
**Validates: Requirements 1.2, 2.2, 3.1, 3.2, 3.3**

### Property 3: Document Upload and Association
*For any* valid document uploaded during registration, the Document_Manager should store the document securely and correctly associate it with the user's profile.
**Validates: Requirements 1.3, 2.3, 4.3**

### Property 4: Registration Without Documents
*For any* registration attempt without document uploads, the Registration_System should complete the registration successfully without errors.
**Validates: Requirements 1.4, 4.5**

### Property 5: Data Validation Consistency
*For any* registration data provided, the Registration_System should validate all fields according to their specific rules and reject invalid data while accepting valid data.
**Validates: Requirements 1.5, 3.4, 6.1, 6.3**

### Property 6: Agent Registration Authority
*For any* authenticated agent attempting to register a student, the Registration_System should create the student account and log the agent-assisted registration.
**Validates: Requirements 2.1, 2.4**

### Property 7: Document Type Validation
*For any* document upload attempt, the Document_Manager should validate file types and sizes according to system constraints and accept only valid documents.
**Validates: Requirements 4.1, 4.2**

### Property 8: Document Status Tracking
*For any* user with document uploads, the Registration_System should accurately track and provide the status of all uploaded and pending documents.
**Validates: Requirements 4.4, 7.1, 7.2, 7.3**

### Property 9: Backward Compatibility Preservation
*For any* existing registration flow or API endpoint, the Registration_System should maintain the same behavior and functionality as before the enhancement.
**Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5**

### Property 10: Security and Sanitization
*For any* input data provided during registration, the Registration_System should sanitize the input and enforce security measures to prevent vulnerabilities.
**Validates: Requirements 6.2, 6.4, 6.5**

### Property 11: Role-Based Document Access
*For any* user requesting document status information, the Registration_System should provide access only to documents they are authorized to view (own documents for students, managed students for agents).
**Validates: Requirements 7.4, 7.5**

### Property 12: Registration Round-Trip Consistency
*For any* successful registration with profile data, retrieving the user profile should return all the originally provided information unchanged.
**Validates: Requirements 3.5**

## Testing Strategy

### Dual Testing Approach
The enhanced student registration system will use both unit tests and property-based tests to ensure comprehensive coverage:

- **Unit tests** will verify specific examples, edge cases, and error conditions
- **Property tests** will verify universal properties across all inputs
- Together they provide comprehensive coverage where unit tests catch concrete bugs and property tests verify general correctness

### Property-Based Testing Configuration
- **Testing Library**: fast-check (JavaScript property-based testing library)
- **Test Iterations**: Minimum 100 iterations per property test
- **Test Tagging**: Each test tagged with **Feature: enhanced-student-registration, Property {number}: {property_text}**
- **Implementation**: Each correctness property implemented by a single property-based test

### Unit Testing Focus Areas
- Specific validation examples for each field type
- Error handling for various failure scenarios
- Integration points between registration and document upload
- Edge cases like empty optional fields and partial data
- Authentication and authorization boundary conditions

### Test Data Generation
- Smart generators that create realistic test data within valid constraints
- Separate generators for basic registration data, extended profile data, and document uploads
- Invalid data generators to test validation and error handling
- Boundary value testing for numeric fields like GPA and graduation year