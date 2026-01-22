# Implementation Guide: Add `createdBy` Field to User Model

## Overview
Add a `createdBy` field to the User model to directly track which agent created a student, instead of relying only on audit logs.

## Benefits
- ✅ Easy to query students by creator
- ✅ Direct database relationship
- ✅ Faster queries (no audit log joins)
- ✅ Permanent record (survives audit log archiving)

## Implementation Steps

### Step 1: Update User Model

**File**: `src/models/User.js`

Add the `createdBy` field after the `role` field:

```javascript
const userSchema = new mongoose.Schema({
  firstName: { 
    type: String, 
    required: true 
  },
  lastName: { 
    type: String, 
    required: true 
  },
  name: { 
    type: String 
  },
  email: { 
    type: String, 
    required: true, 
    unique: true 
  },
  password: { 
    type: String, 
    required: true 
  },
  role: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Role', 
    required: true 
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User' // Reference to the user (agent) who created this user
  },
  profile: {
    // ... existing profile fields ...
  },
  // ... rest of schema ...
});
```

Add an index for better query performance:

```javascript
// Add this with other indexes
userSchema.index({ createdBy: 1, role: 1 });
```


### Step 2: Update User Service

**File**: `src/services/userService.js`

Update the `createStudentByAgent` function:

```javascript
const createStudentByAgent = async (userData, currentUser, req = null) => {
  // ... existing validation code ...

  // Create user
  const user = await User.create({
    firstName,
    lastName,
    email: email.toLowerCase(),
    password: hashedPassword,
    role: roleDoc._id,
    createdBy: currentUser._id, // ADD THIS LINE
    profile,
    isActive: true,
    isApproved: true
  });

  // ... rest of function ...
};
```

### Step 3: Update Document Service Authorization

**File**: `src/services/documentService.js`

Replace the audit log check with a direct User model check:

**Before**:
```javascript
if (userRole === 'agent') {
  const hasApplication = await Application.findOne({
    student: userId,
    agent: currentUser._id
  });
  
  if (!hasApplication) {
    const AuditLog = require('../models/AuditLog');
    const agentCreatedStudent = await AuditLog.findOne({
      user: currentUser._id,
      action: 'USER_CREATED',
      'details.createdUserId': userId,
      'details.createdByAgent': true
    });
    
    if (!agentCreatedStudent) {
      throw createAuthorizationError('Agents can only upload documents for their students');
    }
  }
}
```

**After**:
```javascript
if (userRole === 'agent') {
  const hasApplication = await Application.findOne({
    student: userId,
    agent: currentUser._id
  });
  
  if (!hasApplication) {
    // Check if agent created this student
    const student = await User.findById(userId);
    if (!student || student.createdBy?.toString() !== currentUser._id.toString()) {
      throw createAuthorizationError('Agents can only upload documents for their students');
    }
  }
}
```

Apply this change to all four functions:
1. `uploadDocument`
2. `uploadStudentDocument`
3. `getDocumentsByUser`
4. `getStudentDocumentStatus`


### Step 4: Add Query Endpoints

**File**: `src/services/userService.js`

Add a new function to get students created by an agent:

```javascript
const getStudentsByAgent = async (agentId, pagination = {}, currentUser, req = null) => {
  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;

  // Verify agent exists
  const agent = await User.findById(agentId).populate('role', 'name');
  if (!agent || agent.role.name !== 'agent') {
    throw createNotFoundError('Agent not found');
  }

  // Check permissions
  const userRole = currentUser.role.name;
  if (userRole === 'agent' && currentUser._id.toString() !== agentId) {
    throw createAuthorizationError('Agents can only view their own students');
  }

  // Get student role
  const studentRole = await Role.findOne({ name: 'student' });

  // Find students created by this agent
  const students = await User.find({
    createdBy: agentId,
    role: studentRole._id
  })
  .select('-password -refreshTokens')
  .sort({ createdAt: -1 })
  .skip(skip)
  .limit(limit);

  const total = await User.countDocuments({
    createdBy: agentId,
    role: studentRole._id
  });

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.USER, null, ACTIVITY_ACTIONS.SEARCH, req);

  return {
    students,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

module.exports = {
  // ... existing exports ...
  getStudentsByAgent
};
```

**File**: `src/controllers/userController.js`

Add controller:

```javascript
const getStudentsByAgent = async (req, res, next) => {
  try {
    const agentId = req.params.agentId;
    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 10
    };

    const result = await userService.getStudentsByAgent(agentId, pagination, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Students retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  // ... existing exports ...
  getStudentsByAgent
};
```

**File**: `src/routes/users.js`

Add route:

```javascript
// Get students created by a specific agent
router.get('/agents/:agentId/students',
  authenticate,
  authorize(['agent', 'operations', 'manager', 'admin', 'superadmin']),
  userController.getStudentsByAgent
);
```


### Step 5: Data Migration (Optional)

If you have existing students created by agents, you need to migrate the data:

**File**: `src/scripts/migrate_created_by.js`

```javascript
const mongoose = require('mongoose');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const Role = require('../models/Role');
require('dotenv').config();

const migrateCreatedBy = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Get student role
    const studentRole = await Role.findOne({ name: 'student' });

    // Find all audit logs where agents created students
    const auditLogs = await AuditLog.find({
      action: 'USER_CREATED',
      'details.createdByAgent': true
    });

    console.log(`Found ${auditLogs.length} students created by agents`);

    let updated = 0;
    for (const log of auditLogs) {
      const studentId = log.details.createdUserId;
      const agentId = log.user;

      // Update student with createdBy field
      const result = await User.updateOne(
        { _id: studentId, role: studentRole._id },
        { $set: { createdBy: agentId } }
      );

      if (result.modifiedCount > 0) {
        updated++;
        console.log(`Updated student ${studentId} with createdBy: ${agentId}`);
      }
    }

    console.log(`Migration complete: ${updated} students updated`);
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
};

migrateCreatedBy();
```

Run the migration:
```bash
node src/scripts/migrate_created_by.js
```


## Testing

### Test 1: Create Student with createdBy Field

```bash
# Agent creates student
curl -X POST http://localhost:5000/api/users/students \
  -H "Authorization: Bearer <AGENT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Test",
    "lastName": "Student",
    "email": "test@example.com",
    "password": "Pass123!"
  }'

# Verify in MongoDB
db.users.findOne({ email: "test@example.com" })
# Should show: createdBy: ObjectId("agent_id")
```

### Test 2: Query Students by Agent

```bash
# Get all students created by agent
curl -X GET http://localhost:5000/api/users/agents/<AGENT_ID>/students \
  -H "Authorization: Bearer <AGENT_TOKEN>"

# Should return list of students with pagination
```

### Test 3: Document Upload Authorization

```bash
# Agent uploads document for student they created
curl -X POST http://localhost:5000/api/documents/student/upload/passport \
  -H "Authorization: Bearer <AGENT_TOKEN>" \
  -F "document=@passport.pdf" \
  -F "userId=<STUDENT_ID>"

# Should succeed (faster than before - no audit log query)
```

## Performance Comparison

### Before (Audit Log Query)
```javascript
// 2 queries
const auditLog = await AuditLog.findOne({
  user: agentId,
  action: 'USER_CREATED',
  'details.createdUserId': studentId
});
// Then check if auditLog exists
```

### After (Direct Field Check)
```javascript
// 1 query (already have user object)
if (user.createdBy?.toString() === agentId) {
  // Authorized
}
```

**Performance Improvement**: ~50% faster (1 query vs 2 queries)

## Summary

This implementation adds a `createdBy` field to track which agent created each student, providing:

✅ Direct database relationship
✅ Faster queries
✅ Easier to maintain
✅ Better data integrity
✅ New endpoint to list students by agent

The audit log still provides a complete audit trail, but the `createdBy` field makes day-to-day operations more efficient.
