# Implementation Plan: Educational CRM Backend

## Overview

This implementation plan converts the Educational CRM backend design into discrete coding tasks using JavaScript, Node.js, Express.js, and MongoDB. The tasks are organized to build incrementally, starting with core infrastructure, then authentication, authorization, data models, and finally business logic and APIs.

## Tasks

- [x] 1. Set up project structure and core dependencies
  - Initialize Node.js project with package.json
  - Install core dependencies: express, mongoose, bcryptjs, jsonwebtoken, zod, cors, helmet, morgan
  - Install development dependencies: jest, supertest, fast-check, nodemon
  - Create folder structure: src/, config/, controllers/, middleware/, models/, routes/, services/, utils/, validators/
  - Set up basic Express app with middleware configuration
  - _Requirements: 12.1, 13.2_

- [x] 2. Configure database connection and environment setup
  - Create MongoDB connection configuration with Mongoose
  - Set up environment variable handling with dotenv
  - Create database connection utility with error handling
  - Configure different environments (development, test, production)
  - _Requirements: 13.1, 13.2_

- [-] 3. Implement core data models and schemas
  - [x] 3.1 Create Role model with enum validation
    - Define Role schema with name field and enum constraints
    - Add schema validation for six roles: student, agent, operations, manager, admin, superadmin
    - _Requirements: 2.4, 13.1, 13.5_

  - [ ] 3.2 Write property test for Role model
    - **Property 25: Enum validation consistency**
    - **Validates: Requirements 2.4**

  - [x] 3.3 Create User model with profile and authentication fields
    - Define User schema with name, email, password, role reference
    - Add profile subdocument with dateOfBirth, address, phoneNumber, companyName
    - Include isActive, isApproved, refreshTokens fields
    - Add timestamps and unique constraints
    - _Requirements: 1.1, 3.5, 13.1_

  - [ ] 3.4 Write property test for User model
    - **Property 1: User registration and role assignment**
    - **Validates: Requirements 1.1, 1.2**

  - [x] 3.5 Create University and Course models
    - Define University schema with name and country fields
    - Define Course schema with university reference, description, fees, duration, level enum
    - Add proper ObjectId references and validation
    - _Requirements: 4.1, 4.2, 4.5, 13.3_

  - [ ] 3.6 Write property test for Course model
    - **Property 8: Course and university management**
    - **Validates: Requirements 4.1, 4.2, 4.5**

- [-] 4. Implement authentication system
  - [x] 4.1 Create JWT utility functions
    - Implement token generation for access and refresh tokens
    - Create token verification and decoding functions
    - Add token expiration handling
    - _Requirements: 1.4, 1.7_

  - [x] 4.2 Create password hashing utilities
    - Implement bcrypt password hashing with salt rounds
    - Create password comparison function
    - Add password validation rules
    - _Requirements: 1.5_

  - [ ] 4.3 Write property test for authentication utilities
    - **Property 3: Authentication token management**
    - **Property 4: Password security**
    - **Validates: Requirements 1.4, 1.5, 1.6, 1.7**

  - [x] 4.4 Create authentication middleware
    - Implement JWT token extraction from headers
    - Add token validation and user extraction
    - Handle authentication errors and expired tokens
    - _Requirements: 1.7, 2.1_

  - [ ] 4.5 Write property test for authentication middleware
    - **Property 5: Role-based access control**
    - **Validates: Requirements 2.1, 2.2**

- [-] 5. Implement authorization and RBAC system
  - [x] 5.1 Create role-based authorization middleware
    - Implement permission checking based on user roles
    - Create role hierarchy validation
    - Add endpoint-specific permission requirements
    - _Requirements: 2.1, 2.2, 2.3_

  - [x] 5.2 Create ownership validation utilities
    - Implement data ownership checking functions
    - Add user-specific data access validation
    - Create service-level ownership enforcement
    - _Requirements: 2.5_

  - [ ] 5.3 Write property test for authorization system
    - **Property 6: Ownership enforcement**
    - **Validates: Requirements 2.5, 5.5, 6.3, 7.3, 9.5**

- [-] 6. Create validation schemas and middleware
  - [x] 6.1 Implement Zod validation schemas
    - Create validation schemas for all API endpoints
    - Add request body, query, and parameter validation
    - Implement custom error message formatting
    - _Requirements: 12.1, 12.2_

  - [x] 6.2 Create validation middleware
    - Implement generic validation middleware using Zod
    - Add input sanitization for security
    - Create consistent error response formatting
    - _Requirements: 12.1, 12.5_

  - [ ] 6.3 Write property test for validation system
    - **Property 20: Input validation and error handling**
    - **Validates: Requirements 12.1, 12.2, 12.5**

- [-] 7. Implement error handling system
  - [x] 7.1 Create custom error classes
    - Define ValidationError, AuthenticationError, AuthorizationError classes
    - Add NotFoundError, ConflictError, DatabaseError classes
    - Implement error serialization and logging
    - _Requirements: 12.3, 12.4_

  - [x] 7.2 Create centralized error handling middleware
    - Implement global error handler for Express
    - Add consistent error response formatting
    - Create error logging and monitoring
    - _Requirements: 12.3, 12.4_

  - [ ] 7.3 Write property test for error handling
    - **Property 21: Database error handling**
    - **Validates: Requirements 12.3, 12.4**

- [-] 8. Create remaining data models
  - [x] 8.1 Create Application model
    - Define Application schema with student, course, agent references
    - Add status enum and timestamps
    - Implement proper ObjectId references
    - _Requirements: 5.1, 5.2, 5.4, 13.3_

  - [x] 8.2 Create Document, Commission, Resource, and Task models
    - Define Document schema with user and application references
    - Create Commission schema with agent and application links
    - Implement Resource schema with creator tracking
    - Define Task schema with assignment and status fields
    - _Requirements: 6.1, 7.1, 8.1, 9.1, 13.1_

  - [ ] 8.3 Write property tests for application lifecycle
    - **Property 10: Application lifecycle management**
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4**

- [-] 9. Implement logging system
  - [x] 9.1 Create audit and activity logging utilities
    - Implement immutable audit log creation
    - Create activity log tracking for user actions
    - Add log filtering and retrieval functions
    - _Requirements: 11.1, 11.2, 11.4_

  - [x] 9.2 Create AuditLog and ActivityLog models
    - Define AuditLog schema with user, action, and details
    - Create ActivityLog schema for user activity tracking
    - Add proper indexing for log queries
    - _Requirements: 11.1, 11.2, 13.4_

  - [ ] 9.3 Write property test for logging system
    - **Property 18: Comprehensive audit logging**
    - **Property 19: Activity logging**
    - **Validates: Requirements 11.1, 11.2, 11.4, 11.5**

- [-] 10. Create admin seeding system
  - [x] 10.1 Implement admin seed script
    - Create idempotent admin account creation
    - Add environment variable configuration
    - Implement secure password hashing for admin accounts
    - Add duplicate prevention logic
    - _Requirements: 14.1, 14.2, 14.3, 14.4_

  - [x] 10.2 Write property test for admin seeding
    - **Property 24: Admin seeding idempotency**
    - **Validates: Requirements 14.1, 14.2, 14.3, 14.4**

- [ ] 11. Checkpoint - Core infrastructure complete
  - Ensure all tests pass, ask the user if questions arise.

- [-] 12. Implement authentication services and controllers
  - [x] 12.1 Create AuthService with registration and login logic
    - Implement user registration with role assignment
    - Add login functionality with JWT token generation
    - Create agent approval workflow
    - Add refresh token management
    - _Requirements: 1.1, 1.2, 1.4, 1.6_

  - [x] 12.2 Create AuthController with route handlers
    - Implement POST /auth/register endpoint
    - Add POST /auth/login endpoint
    - Create GET /auth/me endpoint for user profile
    - Add POST /auth/refresh for token refresh
    - _Requirements: 1.1, 1.4, 1.7_

  - [ ] 12.3 Write property test for admin registration prevention
    - **Property 2: Admin registration prevention**
    - **Validates: Requirements 1.3**

- [-] 13. Implement user management system
  - [x] 13.1 Create UserService with CRUD operations
    - Implement user listing with role-based filtering
    - Add user profile updates with validation
    - Create user deletion with cascade handling
    - Add agent approval functionality
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [x] 13.2 Create UserController with admin endpoints
    - Implement GET /users for user listing
    - Add GET /users/:id for single user retrieval
    - Create PUT /users/:id for user updates
    - Add DELETE /users/:id for user deletion
    - Implement PUT /users/:id/approve for agent approval
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [ ] 13.3 Write property test for admin user management
    - **Property 7: Admin user management**
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4**

- [-] 14. Implement course and university management
  - [x] 14.1 Create CourseService and UniversityService
    - Implement university CRUD operations
    - Add course CRUD with university associations
    - Create course search and filtering functionality
    - Add proper validation and error handling
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [x] 14.2 Create CourseController and UniversityController
    - Implement GET /courses with search functionality
    - Add POST /courses for course creation
    - Create PUT /courses/:id for updates
    - Add university management endpoints
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [ ] 14.3 Write property test for course search
    - **Property 9: Course search functionality**
    - **Validates: Requirements 4.3**

- [-] 15. Implement application management system
  - [x] 15.1 Create ApplicationService
    - Implement application creation with proper associations
    - Add status update functionality with validation
    - Create application retrieval with ownership checks
    - Add commission creation on approval
    - _Requirements: 5.1, 5.2, 5.3, 7.1_

  - [x] 15.2 Create ApplicationController
    - Implement GET /applications with role-based filtering
    - Add POST /applications for submission
    - Create PUT /applications/:id for status updates
    - Add GET /applications/student/:id endpoint
    - _Requirements: 5.1, 5.3, 5.5_

  - [ ] 15.3 Write property test for commission management
    - **Property 13: Commission management**
    - **Validates: Requirements 7.1, 7.2, 7.5**

- [-] 16. Implement document management system
  - [x] 16.1 Create DocumentService with file handling
    - Implement file upload with validation
    - Add document-application association
    - Create ownership-based retrieval
    - Add file and record deletion
    - _Requirements: 6.1, 6.2, 6.4, 6.5_

  - [x] 16.2 Create DocumentController with upload endpoints
    - Implement POST /documents/upload with multer
    - Add GET /documents/user/:id for user documents
    - Create DELETE /documents/:id for deletion
    - Add file type and size validation
    - _Requirements: 6.1, 6.4, 6.5_

  - [ ] 16.3 Write property test for document management
    - **Property 11: Document management round trip**
    - **Property 12: Document validation and association**
    - **Validates: Requirements 6.1, 6.2, 6.4, 6.5**

- [-] 17. Implement resource library system
  - [x] 17.1 Create ResourceService
    - Implement resource creation with content handling
    - Add role-based resource access control
    - Create resource deletion with file cleanup
    - Add creator tracking and metadata management
    - _Requirements: 8.1, 8.2, 8.3, 8.5_

  - [x] 17.2 Create ResourceController
    - Implement GET /resources with permission filtering
    - Add POST /resources for admin creation
    - Create DELETE /resources/:id for removal
    - Add support for both text and file resources
    - _Requirements: 8.1, 8.2, 8.3, 8.4_

  - [ ] 17.3 Write property test for resource management
    - **Property 14: Resource library management**
    - **Property 15: Resource access control**
    - **Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5**

- [-] 18. Implement task management system
  - [x] 18.1 Create TaskService
    - Implement task creation with assignment
    - Add status update functionality
    - Create role-based task retrieval
    - Add task assignment and ownership validation
    - _Requirements: 9.1, 9.2, 9.3, 9.5_

  - [x] 18.2 Create TaskController
    - Implement GET /tasks with role filtering
    - Add POST /tasks for creation
    - Create PUT /tasks/:id for status updates
    - Add assignment and ownership checks
    - _Requirements: 9.1, 9.3, 9.5_

  - [ ] 18.3 Write property test for task management
    - **Property 16: Task management workflow**
    - **Validates: Requirements 9.1, 9.2, 9.3**

- [-] 19. Implement dashboard and analytics system
  - [x] 19.1 Create DashboardService with aggregation pipelines
    - Implement student dashboard with application summaries
    - Add agent dashboard with metrics and commissions
    - Create operations dashboard with task queues
    - Add manager dashboard with team performance
    - Implement admin dashboard with system statistics
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

  - [x] 19.2 Create DashboardController
    - Implement GET /dashboard endpoint with role-based responses
    - Add MongoDB aggregation for metrics calculation
    - Create efficient queries with proper indexing
    - Add caching for performance optimization
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

  - [ ] 19.3 Write property test for dashboard system
    - **Property 17: Role-based dashboard access**
    - **Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5**

- [-] 20. Add database indexes and performance optimization
  - [x] 20.1 Implement database indexes
    - Add indexes for User collection (email, role, phone)
    - Create indexes for Application collection (student, agent, status)
    - Add indexes for Course collection (university, level, text search)
    - Implement indexes for all timestamp and reference fields
    - _Requirements: 13.4_

  - [ ] 20.2 Write property test for database schema compliance
    - **Property 22: Database schema compliance**
    - **Property 23: Database performance optimization**
    - **Validates: Requirements 13.1, 13.2, 13.3, 13.4, 13.5**

- [-] 21. Create API routes and integrate all components
  - [x] 21.1 Set up Express routes with middleware
    - Create route files for all controllers
    - Add authentication and authorization middleware to protected routes
    - Implement validation middleware for all endpoints
    - Add rate limiting and security headers
    - _Requirements: 2.1, 12.1_

  - [x] 21.2 Wire all components together in main app
    - Connect all routes to Express app
    - Add global error handling middleware
    - Configure CORS and security middleware
    - Set up logging and monitoring
    - _Requirements: 12.3_

- [ ] 22. Final integration and testing
  - [ ] 22.1 Create integration test suite
    - Test complete authentication flow
    - Verify role-based access control across all endpoints
    - Test application lifecycle from creation to completion
    - Validate dashboard data accuracy
    - _Requirements: All requirements_

  - [ ] 22.2 Write comprehensive property tests for system integration
    - Test cross-service interactions and data consistency
    - Validate end-to-end workflows
    - Ensure proper error propagation and handling

- [ ] 23. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with comprehensive testing ensure robust validation from the start
- Each task references specific requirements for traceability
- Property tests validate universal correctness properties using fast-check library
- Unit tests validate specific examples and edge cases using Jest
- Database operations use Mongoose ODM with proper schema validation
- All authentication uses JWT with bcrypt password hashing
- Role-based access control is enforced at middleware and service levels