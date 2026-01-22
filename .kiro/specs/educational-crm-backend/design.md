# Design Document

## Overview

The Educational CRM backend is a Node.js application built with Express.js that provides RESTful APIs for managing student recruitment processes. The system implements role-based access control (RBAC) with six distinct user roles, JWT-based authentication, and comprehensive data management for educational institutions.

The architecture follows a layered approach with clear separation of concerns: routes handle HTTP requests, controllers orchestrate business logic, services contain domain logic, and models define data structures. This design ensures maintainability, testability, and scalability.

## Architecture

### System Architecture

```mermaid
graph TB
    Client[React Frontend] --> API[Express.js API Layer]
    API --> Auth[Authentication Middleware]
    API --> RBAC[Authorization Middleware]
    API --> Valid[Validation Middleware]
    API --> Routes[Route Handlers]
    Routes --> Controllers[Controllers]
    Controllers --> Services[Business Services]
    Services --> Models[Mongoose Models]
    Models --> DB[(MongoDB Database)]
    
    API --> ErrorHandler[Error Handler]
    Services --> Logs[Audit & Activity Logs]
```

### Technology Stack

- **Runtime**: Node.js with Express.js framework
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens) with bcrypt password hashing
- **Validation**: Zod schema validation library
- **File Storage**: Local filesystem with configurable paths
- **Logging**: Custom audit and activity logging system

### Folder Structure

```
src/
├── config/
│   ├── database.js
│   ├── jwt.js
│   └── upload.js
├── controllers/
│   ├── authController.js
│   ├── userController.js
│   ├── courseController.js
│   └── ...
├── middleware/
│   ├── auth.js
│   ├── rbac.js
│   ├── validation.js
│   └── errorHandler.js
├── models/
│   ├── User.js
│   ├── Role.js
│   ├── Course.js
│   └── ...
├── routes/
│   ├── auth.js
│   ├── users.js
│   ├── courses.js
│   └── ...
├── services/
│   ├── authService.js
│   ├── userService.js
│   ├── courseService.js
│   └── ...
├── utils/
│   ├── logger.js
│   ├── seedAdmin.js
│   └── helpers.js
├── validators/
│   ├── authValidators.js
│   ├── userValidators.js
│   └── ...
└── app.js
```

## Components and Interfaces

### Authentication System

**JWT Token Structure**:
- Access tokens: Short-lived (15 minutes), contain user ID and role
- Refresh tokens: Long-lived (7 days), used to generate new access tokens
- Tokens include role information for authorization decisions

**Password Security**:
- bcrypt hashing with salt rounds (minimum 12)
- Password complexity requirements enforced at validation layer
- Secure password reset mechanism with time-limited tokens

### Authorization Middleware

**Role Hierarchy**:
```
Super Admin > Admin > Manager > Operations > Agent > Student
```

**Permission Matrix**:
- **Student**: Own data only (applications, documents, profile)
- **Agent**: Own students and applications, commission data
- **Operations**: All applications, tasks, document verification
- **Manager**: Team oversight, approvals, performance metrics
- **Admin**: User management, system configuration, master data
- **Super Admin**: Full system access, admin management

### Validation Layer

**Zod Schema Integration**:
- Request body validation for all POST/PUT endpoints
- Query parameter validation for filtering and pagination
- Path parameter validation for resource IDs
- Custom error messages for user-friendly feedback

**Validation Middleware Pattern**:
```javascript
const validateRequest = (schema) => (req, res, next) => {
  try {
    schema.parse({
      body: req.body,
      query: req.query,
      params: req.params
    });
    next();
  } catch (error) {
    next(new ValidationError(error.errors));
  }
};
```

### Service Layer Architecture

**Service Responsibilities**:
- Business logic implementation
- Data transformation and aggregation
- Cross-model operations and transactions
- Ownership and permission enforcement
- Audit logging for sensitive operations

**Service Interface Pattern**:
```javascript
class BaseService {
  async create(data, user) { /* Implementation */ }
  async findById(id, user) { /* Implementation */ }
  async update(id, data, user) { /* Implementation */ }
  async delete(id, user) { /* Implementation */ }
  async findAll(filters, user) { /* Implementation */ }
}
```

## Data Models

### Core Entities

**User Model**:
```javascript
{
  name: String (required),
  email: String (required, unique),
  password: String (required, hashed),
  role: ObjectId (ref: Role, required),
  profile: {
    dateOfBirth: Date,
    address: String,
    phoneNumber: String,
    companyName: String // For agents
  },
  isActive: Boolean (default: true),
  isApproved: Boolean (default: false), // For agent approval
  refreshTokens: [String], // For JWT refresh
  createdAt: Date,
  updatedAt: Date
}
```

**Application Model**:
```javascript
{
  student: ObjectId (ref: User, required),
  course: ObjectId (ref: Course, required),
  agent: ObjectId (ref: User), // Optional, set when agent creates
  status: Enum ['pending', 'approved', 'rejected', 'in_progress'],
  documents: [ObjectId] (ref: Document),
  submissionDate: Date,
  lastUpdated: Date,
  notes: String,
  createdAt: Date,
  updatedAt: Date
}
```

### Relationship Patterns

**Ownership Relationships**:
- Students own their applications and documents
- Agents own students they registered and their applications
- Operations staff can access all applications for processing
- Managers can access team-related data for oversight

**Reference Integrity**:
- All ObjectId references include proper validation
- Cascade deletion policies for dependent documents
- Referential integrity checks in service layer

### Database Indexes

**Performance Indexes**:
```javascript
// User collection
{ email: 1 } // Unique index for authentication
{ role: 1, isActive: 1 } // Role-based queries
{ 'profile.phoneNumber': 1 } // Contact lookup

// Application collection
{ student: 1, status: 1 } // Student application queries
{ agent: 1, createdAt: -1 } // Agent dashboard queries
{ status: 1, createdAt: -1 } // Operations queue queries

// Course collection
{ university: 1, level: 1 } // Course search queries
{ name: 'text', description: 'text' } // Text search
```

## Error Handling

### Centralized Error Handler

**Error Types**:
- `ValidationError`: Zod validation failures
- `AuthenticationError`: JWT or login failures
- `AuthorizationError`: Permission denied
- `NotFoundError`: Resource not found
- `ConflictError`: Duplicate resources
- `DatabaseError`: MongoDB operation failures

**Error Response Format**:
```javascript
{
  success: false,
  error: {
    type: 'ValidationError',
    message: 'Request validation failed',
    details: [
      {
        field: 'email',
        message: 'Invalid email format'
      }
    ]
  },
  timestamp: '2024-01-09T10:30:00Z',
  requestId: 'uuid-v4'
}
```

### Error Logging Strategy

**Audit Logs**: Immutable records of sensitive operations
- User authentication attempts
- Role changes and permission grants
- Data modifications by admin users
- System configuration changes

**Activity Logs**: User action tracking
- API endpoint access
- Resource creation/modification
- Search queries and filters
- Dashboard access patterns

## Testing Strategy

### Dual Testing Approach

The system will implement both unit testing and property-based testing to ensure comprehensive coverage:

**Unit Tests**:
- Specific examples demonstrating correct behavior
- Edge cases and error conditions
- Integration points between components
- Authentication and authorization flows

**Property-Based Tests**:
- Universal properties that hold for all inputs
- Comprehensive input coverage through randomization
- Minimum 100 iterations per property test
- Each test tagged with feature and property reference

**Testing Configuration**:
- **Framework**: Jest for unit tests, fast-check for property-based testing
- **Coverage**: Minimum 80% code coverage requirement
- **Test Organization**: Co-located with source files using `.test.js` suffix
- **Property Test Tags**: Format: `Feature: educational-crm-backend, Property {number}: {property_text}`

**Testing Priorities**:
1. Authentication and authorization mechanisms
2. Data validation and sanitization
3. Role-based access control enforcement
4. Database operations and data integrity
5. API endpoint functionality and error handling

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: User Registration and Role Assignment
*For any* valid user registration request, the system should create a user account with the appropriate role assigned, and agent registrations should remain inactive until admin approval.
**Validates: Requirements 1.1, 1.2**

### Property 2: Admin Registration Prevention
*For any* registration request with admin or superadmin role, the system should reject the request and return an appropriate error.
**Validates: Requirements 1.3**

### Property 3: Authentication Token Management
*For any* valid user credentials, login should return both access and refresh JWT tokens, and invalid credentials should return authentication errors.
**Validates: Requirements 1.4, 1.6, 1.7**

### Property 4: Password Security
*For any* user account creation or password update, the stored password should be a bcrypt hash, never plaintext.
**Validates: Requirements 1.5**

### Property 5: Role-Based Access Control
*For any* API endpoint request, the system should verify user roles against required permissions and deny access when permissions are insufficient.
**Validates: Requirements 2.1, 2.2, 2.3**

### Property 6: Ownership Enforcement
*For any* data access request, users should only be able to access their own data or data they created, with proper ownership validation at the service layer.
**Validates: Requirements 2.5, 5.5, 6.3, 7.3, 9.5**

### Property 7: Admin User Management
*For any* admin user management operation (list, update, delete, approve), the system should properly validate permissions and execute the operation with appropriate data handling.
**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

### Property 8: Course and University Management
*For any* course or university creation/update operation, the system should validate the data, maintain proper associations, and support only valid course levels.
**Validates: Requirements 4.1, 4.2, 4.4, 4.5**

### Property 9: Course Search Functionality
*For any* course search query, the system should return properly filtered results based on the search criteria provided.
**Validates: Requirements 4.3**

### Property 10: Application Lifecycle Management
*For any* application creation or status update, the system should maintain proper student-course-agent associations and validate status transitions.
**Validates: Requirements 5.1, 5.2, 5.3, 5.4**

### Property 11: Document Management Round Trip
*For any* document upload, the system should store both the file and database record, and deletion should remove both components completely.
**Validates: Requirements 6.1, 6.4**

### Property 12: Document Validation and Association
*For any* document upload, the system should validate file types and sizes, and properly link documents to applications when specified.
**Validates: Requirements 6.2, 6.5**

### Property 13: Commission Management
*For any* approved application with an associated agent, the system should create a commission record and allow proper status management by admins.
**Validates: Requirements 7.1, 7.2, 7.5**

### Property 14: Resource Library Management
*For any* resource creation, update, or deletion by admins, the system should properly handle both text content and file-based resources while tracking creator information.
**Validates: Requirements 8.1, 8.3, 8.4, 8.5**

### Property 15: Resource Access Control
*For any* resource access request, the system should return only resources that the user has permission to view based on their role.
**Validates: Requirements 8.2**

### Property 16: Task Management Workflow
*For any* task creation, assignment, or status update, the system should maintain proper user associations and validate status transitions.
**Validates: Requirements 9.1, 9.2, 9.3**

### Property 17: Role-Based Dashboard Access
*For any* dashboard access request, the system should return role-appropriate metrics and data aggregations specific to the user's permissions and responsibilities.
**Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5**

### Property 18: Comprehensive Audit Logging
*For any* sensitive system action, the system should create immutable audit log entries with complete timestamp, user, and action information.
**Validates: Requirements 11.1, 11.3, 11.4**

### Property 19: Activity Logging
*For any* user system action, the system should create activity log entries that can be filtered and retrieved by authorized users.
**Validates: Requirements 11.2, 11.5**

### Property 20: Input Validation and Error Handling
*For any* API request, the system should validate input using Zod schemas, sanitize data for security, and return consistent error responses when validation fails.
**Validates: Requirements 12.1, 12.2, 12.3, 12.5**

### Property 21: Database Error Handling
*For any* database operation failure, the system should return appropriate error codes and messages without exposing sensitive system information.
**Validates: Requirements 12.4**

### Property 22: Database Schema Compliance
*For any* database operation, the system should use Mongoose ODM with proper schema validation, maintain referential integrity, and enforce enum constraints for status fields.
**Validates: Requirements 13.1, 13.2, 13.3, 13.5**

### Property 23: Database Performance Optimization
*For any* database query, the system should utilize appropriate indexes to ensure optimal performance for common query patterns.
**Validates: Requirements 13.4**

### Property 24: Admin Seeding Idempotency
*For any* execution of the admin seed script, the system should create admin accounts from environment variables without creating duplicates, using secure password hashing.
**Validates: Requirements 14.1, 14.2, 14.3, 14.4**

### Property 25: Enum Validation Consistency
*For any* status field update across all entities (applications, commissions, tasks, users), the system should only accept predefined enum values and reject invalid status values.
**Validates: Requirements 2.4, 4.5, 5.4, 7.4, 9.4**