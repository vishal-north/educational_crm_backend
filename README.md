# Educational CRM Backend Project Document

## 1. Introduction

This document outlines the backend specifications for the Educational CRM application. The backend will be built using Node.js and MongoDB, and will provide a RESTful API for the existing React frontend. The application is designed to be a comprehensive platform for managing the student recruitment process, with distinct functionalities for various user roles.

## 2. Technology Stack

- **Backend Framework:** Node.js with Express.js
- **Database:** MongoDB
- **Authentication:** JSON Web Tokens (JWT)

## 3. User Roles

The application will support the following user roles:

- **Student:** An individual seeking educational opportunities.
- **Agent:** A representative who recruits and manages students.
- **Operations:** Staff responsible for processing applications and managing workflows.
- **Manager:** A supervisor who oversees team performance and handles escalations.
- **Admin:** An administrator who manages users, roles, and system settings.
- **Super Admin:** The highest-level administrator with full system control.

## 4. Functionalities by User Role

### 4.1. Student

- View personal dashboard with application summaries and alerts.
- Track the status of submitted applications.
- Access a library of resources (e.g., guides, videos).
- Upload and manage personal documents.
- Search and filter courses.
- Access a help and FAQ section.

### 4.2. Agent

- View a dashboard with key metrics (e.g., student sign-ups, application statuses).
- Manage a list of registered students.
- Track commission earnings and statements.
- Search for courses on behalf of students.
- Submit and manage student applications.
- Generate and view reports on student progress and commissions.

### 4.3. Operations

- View a dashboard with operational tasks and queues.
- Manage a task queue for application processing.
- Perform document and information verification.
- Manage the lifecycle of all applications.
- Allocate students to counselors or agents.
- Oversee the counseling workflow.
- Generate operational reports.

### 4.4. Manager

- View a dashboard with team performance metrics.
- Monitor the performance of agents and operations staff.
- Handle escalated issues and cases.
- Manage approval workflows for applications or commissions.
- Access and review detailed reports.

### 4.5. Admin

- View an administrative dashboard.
- Manage user accounts and roles.
- Configure role-based access control (RBAC) settings.
- Manage master data (e.g., universities, courses).
- View audit logs of system activity.
- Set up document upload requirements.
- Configure commission slabs and rules.
- Manage the resources library.
- Configure application settings.

### 4.6. Super Admin

- Has all the capabilities of an Admin.
- Manages system-wide configurations and settings.

## 5. Database Schema (MongoDB)

Below are the proposed MongoDB collections and their schemas. We will use Mongoose for Object Data Modeling (ODM).

```javascript
// rolesCollection.js
const roleSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, enum: ['student', 'agent', 'operations', 'manager', 'admin', 'superadmin'] }
});

// usersCollection.js
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', required: true },
  profile: {
    dateOfBirth: { type: Date },
    address: { type: String },
    phoneNumber: { type: String },
    companyName: { type: String } // For agents
  }
}, { timestamps: true });

// universitiesCollection.js
const universitySchema = new mongoose.Schema({
  name: { type: String, required: true },
  country: { type: String, required: true }
});

// coursesCollection.js
const courseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  university: { type: mongoose.Schema.Types.ObjectId, ref: 'University', required: true },
  description: { type: String },
  fees: { type: Number },
  duration: { type: String },
  level: { type: String, enum: ['Bachelors', 'Masters', 'PhD'] }
});

// applicationsCollection.js
const applicationSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  agent: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, required: true, enum: ['pending', 'approved', 'rejected', 'in_progress'] }
}, { timestamps: true });

// documentsCollection.js
const documentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  application: { type: mongoose.Schema.Types.ObjectId, ref: 'Application' },
  fileName: { type: String, required: true },
  filePath: { type: String, required: true },
  documentType: { type: String }
}, { timestamps: true });

// commissionsCollection.js
const commissionSchema = new mongoose.Schema({
  agent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  application: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', required: true },
  amount: { type: Number, required: true },
  status: { type: String, required: true, enum: ['pending', 'paid'] }
}, { timestamps: true });

// resourcesCollection.js
const resourceSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String },
  filePath: { type: String },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// tasksCollection.js
const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, required: true, enum: ['pending', 'in_progress', 'completed'] },
  dueDate: { type: Date }
}, { timestamps: true });

// auditLogsCollection.js
const auditLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true },
  details: { type: Object }
}, { timestamps: true });
```

## 6. RESTful API Endpoints

### 6.1. Authentication

- `POST /api/auth/register`: Register a new user.
- `POST /api/auth/login`: Log in a user and return a JWT.
- `GET /api/auth/me`: Get the current user's profile.

### 6.2. Users

- `GET /api/users`: Get a list of all users (Admin).
- `GET /api/users/:id`: Get a single user by ID (Admin).
- `PUT /api/users/:id`: Update a user's information (Admin).
- `DELETE /api/users/:id`: Delete a user (Admin).

### 6.3. Courses

- `GET /api/courses`: Get a list of all courses.
- `GET /api/courses/:id`: Get a single course by ID.
- `POST /api/courses`: Create a new course (Admin).
- `PUT /api/courses/:id`: Update a course (Admin).
- `DELETE /api/courses/:id`: Delete a course (Admin).

### 6.4. Applications

- `GET /api/applications`: Get a list of all applications (Admin, Manager, Operations).
- `GET /api/applications/student/:studentId`: Get all applications for a student.
- `GET /api/applications/:id`: Get a single application by ID.
- `POST /api/applications`: Create a new application (Agent, Student).
- `PUT /api/applications/:id`: Update an application's status (Operations, Manager).

### 6.5. Documents

- `POST /api/documents/upload`: Upload a new document.
- `GET /api/documents/user/:userId`: Get all documents for a user.
- `DELETE /api/documents/:id`: Delete a document.

### 6.6. Commissions

- `GET /api/commissions/agent/:agentId`: Get all commissions for an agent.
- `POST /api/commissions`: Create a new commission record (Admin).
- `PUT /api/commissions/:id`: Update a commission's status (Admin).

### 6.7. Resources

- `GET /api/resources`: Get a list of all resources.
- `POST /api/resources`: Create a new resource (Admin).
- `DELETE /api/resources/:id`: Delete a resource (Admin).

### 6.8. Tasks

- `GET /api/tasks`: Get a list of all tasks (Operations, Manager).
- `POST /api/tasks`: Create a new task (Operations, Manager).
- `PUT /api/tasks/:id`: Update a task's status (Operations).

## 7. Authentication and Authorization

- **Authentication:** User authentication will be managed using JSON Web Tokens (JWT). Upon successful login, the server will issue a JWT containing the user's ID and role. This token must be included in the `Authorization` header of all subsequent API requests to access protected resources.
- **Authorization:** A role-based authorization middleware will be implemented to protect API endpoints. This middleware will verify the user's role from the JWT and grant or deny access to resources based on predefined permissions. For example, endpoints for user management will be restricted to users with the "Admin" or "Super Admin" role.
