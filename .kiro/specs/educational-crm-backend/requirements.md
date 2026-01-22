# Requirements Document

## Introduction

This document specifies the requirements for an Educational CRM backend system that manages student recruitment processes across multiple user roles. The system provides RESTful APIs for a React frontend and handles authentication, authorization, data management, and role-based workflows.

## Glossary

- **System**: The Educational CRM backend application
- **User**: Any authenticated person using the system
- **Student**: An individual seeking educational opportunities
- **Agent**: A representative who recruits and manages students
- **Operations**: Staff responsible for processing applications and managing workflows
- **Manager**: A supervisor who oversees team performance and handles escalations
- **Admin**: An administrator who manages users, roles, and system settings
- **Super_Admin**: The highest-level administrator with full system control
- **Application**: A student's request to enroll in a specific course
- **Commission**: Payment earned by agents for successful student applications
- **Resource**: Educational materials, guides, or documents available to users
- **Task**: Work items assigned to operations staff for processing
- **JWT**: JSON Web Token used for authentication
- **RBAC**: Role-Based Access Control system

## Requirements

### Requirement 1: User Authentication and Registration

**User Story:** As a user, I want to authenticate securely with the system, so that I can access role-appropriate functionality.

#### Acceptance Criteria

1. WHEN a student or agent registers, THE System SHALL create a new user account with appropriate role assignment
2. WHEN an agent registers, THE System SHALL require admin approval before account activation
3. WHEN a user attempts to register as admin or super admin, THE System SHALL reject the registration request
4. WHEN a user logs in with valid credentials, THE System SHALL return both access and refresh JWT tokens
5. THE System SHALL hash all passwords using bcrypt before storage
6. WHEN a user provides invalid credentials, THE System SHALL return an authentication error
7. WHEN a JWT token is provided, THE System SHALL validate the token and extract user information

### Requirement 2: Role-Based Authorization

**User Story:** As a system administrator, I want role-based access control, so that users can only access functionality appropriate to their role.

#### Acceptance Criteria

1. THE System SHALL implement middleware that verifies user roles before granting access to protected endpoints
2. WHEN a user accesses an endpoint, THE System SHALL check their role against required permissions
3. WHEN a user lacks required permissions, THE System SHALL return an authorization error
4. THE System SHALL support six distinct roles: student, agent, operations, manager, admin, superadmin
5. THE System SHALL enforce ownership rules where users can only access their own data or data they created

### Requirement 3: User Management

**User Story:** As an admin, I want to manage user accounts, so that I can control system access and maintain user data.

#### Acceptance Criteria

1. WHEN an admin requests user lists, THE System SHALL return all users with their profile information
2. WHEN an admin updates user information, THE System SHALL validate and save the changes
3. WHEN an admin deletes a user, THE System SHALL remove the user account and associated data
4. WHEN an admin approves an agent registration, THE System SHALL activate the agent account
5. THE System SHALL maintain user profile information including personal details and role-specific data

### Requirement 4: Course and University Management

**User Story:** As an admin, I want to manage courses and universities, so that students and agents can search and apply for educational opportunities.

#### Acceptance Criteria

1. WHEN an admin creates a university, THE System SHALL store the university name and country
2. WHEN an admin creates a course, THE System SHALL associate it with a university and store course details
3. WHEN users search for courses, THE System SHALL return filtered results based on search criteria
4. WHEN an admin updates course information, THE System SHALL validate and save the changes
5. THE System SHALL support course levels: Bachelors, Masters, PhD

### Requirement 5: Application Management

**User Story:** As a student or agent, I want to submit and track applications, so that I can manage the enrollment process.

#### Acceptance Criteria

1. WHEN a student or agent submits an application, THE System SHALL create an application record linking student and course
2. WHEN an application is created by an agent, THE System SHALL associate the agent with the application
3. WHEN operations staff updates application status, THE System SHALL validate the status change
4. THE System SHALL support application statuses: pending, approved, rejected, in_progress
5. WHEN a user requests application data, THE System SHALL return applications they are authorized to view

### Requirement 6: Document Management

**User Story:** As a user, I want to upload and manage documents, so that I can provide required documentation for applications.

#### Acceptance Criteria

1. WHEN a user uploads a document, THE System SHALL store the file and create a document record
2. WHEN a document is associated with an application, THE System SHALL link the document to the application
3. WHEN a user requests their documents, THE System SHALL return only documents they own
4. WHEN a user deletes a document, THE System SHALL remove both the file and database record
5. THE System SHALL validate file types and sizes before accepting uploads

### Requirement 7: Commission Management

**User Story:** As an agent, I want to track my commissions, so that I can monitor my earnings from successful applications.

#### Acceptance Criteria

1. WHEN an application is approved, THE System SHALL create a commission record for the associated agent
2. WHEN an admin updates commission status, THE System SHALL validate the status change
3. WHEN an agent requests commission data, THE System SHALL return only their own commission records
4. THE System SHALL support commission statuses: pending, paid
5. THE System SHALL calculate commission amounts based on application success

### Requirement 8: Resource Library Management

**User Story:** As an admin, I want to manage educational resources, so that users can access helpful materials and guides.

#### Acceptance Criteria

1. WHEN an admin creates a resource, THE System SHALL store the resource content and metadata
2. WHEN users request resources, THE System SHALL return available resources based on their permissions
3. WHEN an admin deletes a resource, THE System SHALL remove the resource and associated files
4. THE System SHALL support both text content and file-based resources
5. THE System SHALL track who created each resource

### Requirement 9: Task Management

**User Story:** As operations staff, I want to manage tasks, so that I can track and complete work items efficiently.

#### Acceptance Criteria

1. WHEN operations or manager creates a task, THE System SHALL store the task with assignment information
2. WHEN a task is assigned to a user, THE System SHALL associate the task with that user
3. WHEN operations staff updates task status, THE System SHALL validate and save the status change
4. THE System SHALL support task statuses: pending, in_progress, completed
5. WHEN users request tasks, THE System SHALL return tasks assigned to them or tasks they can manage

### Requirement 10: Dashboard and Analytics

**User Story:** As a user, I want role-specific dashboards, so that I can view relevant metrics and summaries for my work.

#### Acceptance Criteria

1. WHEN a student accesses their dashboard, THE System SHALL return application summaries and personal metrics
2. WHEN an agent accesses their dashboard, THE System SHALL return student counts, application statuses, and commission summaries
3. WHEN operations staff accesses their dashboard, THE System SHALL return task queues and processing metrics
4. WHEN a manager accesses their dashboard, THE System SHALL return team performance metrics and approval queues
5. WHEN an admin accesses their dashboard, THE System SHALL return system-wide statistics and user management data

### Requirement 11: Audit and Activity Logging

**User Story:** As an admin, I want comprehensive logging, so that I can track system usage and maintain security.

#### Acceptance Criteria

1. WHEN a user performs a sensitive action, THE System SHALL create an immutable audit log entry
2. WHEN a user performs any system action, THE System SHALL create an activity log entry
3. THE System SHALL log user authentication attempts and authorization failures
4. THE System SHALL store log entries with timestamps, user information, and action details
5. WHEN an admin requests logs, THE System SHALL return log data based on specified filters

### Requirement 12: Data Validation and Error Handling

**User Story:** As a developer, I want comprehensive input validation, so that the system maintains data integrity and provides clear error messages.

#### Acceptance Criteria

1. THE System SHALL validate all API request data using Zod schemas before processing
2. WHEN validation fails, THE System SHALL return detailed error messages indicating the validation issues
3. THE System SHALL implement centralized error handling for consistent error responses
4. WHEN database operations fail, THE System SHALL return appropriate error codes and messages
5. THE System SHALL sanitize all user inputs to prevent security vulnerabilities

### Requirement 13: Database Schema and Relationships

**User Story:** As a developer, I want well-defined database schemas, so that data relationships are maintained and queries are efficient.

#### Acceptance Criteria

1. THE System SHALL implement all MongoDB collections as specified in the schema design
2. THE System SHALL use Mongoose ODM for all database operations and schema validation
3. THE System SHALL maintain referential integrity through ObjectId references between collections
4. THE System SHALL implement appropriate database indexes for query performance
5. THE System SHALL use enums for status fields to ensure data consistency

### Requirement 14: Admin Pre-Seeding

**User Story:** As a system administrator, I want to initialize the system with admin accounts, so that I can begin managing the system immediately after deployment.

#### Acceptance Criteria

1. THE System SHALL provide an idempotent seed script that creates initial admin accounts
2. WHEN the seed script runs, THE System SHALL create admin and super admin accounts from environment variables
3. THE System SHALL securely hash admin passwords before storing them in the database
4. WHEN the seed script runs multiple times, THE System SHALL not create duplicate admin accounts
5. THE System SHALL document the process for running the seed script in deployment instructions