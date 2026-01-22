# Operations User Permissions Update

## Change Summary

Updated the `GET /api/users` route to allow **operations users** to view all users in the system.

## What Changed

### Before
```javascript
// GET /users - List all users (Admin and above)
router.get('/', 
  hasMinimumRole('admin'),  // Only admin and superadmin
  validatePagination,
  validate(getUsersSchema),
  userController.getAllUsers
);
```

### After
```javascript
// GET /users - List all users (Operations and above)
router.get('/', 
  hasMinimumRole('operations'),  // Operations, manager, admin, and superadmin
  validatePagination,
  validate(getUsersSchema),
  userController.getAllUsers
);
```

## Who Can Access Now

| Role | Can Access GET /api/users | Role Level |
|------|---------------------------|------------|
| Student | ❌ No | 1 |
| Agent | ❌ No | 2 |
| **Operations** | **✅ Yes** | **3** |
| Manager | ✅ Yes | 4 |
| Admin | ✅ Yes | 5 |
| Superadmin | ✅ Yes | 6 |

## Why This Change?

Operations users need to view all users to:
- Verify student documents
- Approve applications
- Manage student records
- Generate reports
- Perform operational tasks

## Testing

### 1. Restart the Server (REQUIRED)
```bash
# Stop the server (Ctrl+C)
# Then restart
npm start
```

### 2. Test Operations User Access
```bash
# Login as operations user
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"operations@example.com","password":"operations123"}'

# Copy the accessToken from response

# Get all users
curl -X GET "http://localhost:5000/api/users?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Users retrieved successfully",
  "data": {
    "users": [
      {
        "_id": "...",
        "name": "...",
        "email": "...",
        "role": "...",
        "isActive": true,
        "isApproved": true
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "pages": 3
    }
  }
}
```

### 3. Test Agent User (Should Fail)
```bash
# Login as agent
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"david@gmail.com","password":"YOUR_PASSWORD"}'

# Try to get all users (should fail)
curl -X GET "http://localhost:5000/api/users?page=1&limit=10" \
  -H "Authorization: Bearer AGENT_ACCESS_TOKEN"
```

**Expected Response:**
```json
{
  "success": false,
  "error": {
    "type": "AuthorizationError",
    "message": "Insufficient permissions"
  }
}
```

## Query Parameters

The endpoint supports filtering and pagination:

```bash
# Basic pagination
GET /api/users?page=1&limit=10

# Filter by role
GET /api/users?role=student&page=1&limit=10

# Filter by active status
GET /api/users?isActive=true&page=1&limit=10

# Filter by approval status
GET /api/users?isApproved=false&page=1&limit=10

# Combine filters
GET /api/users?role=agent&isApproved=true&page=1&limit=20
```

## Use Cases for Operations Users

Now that operations users can view all users, they can:

1. **View All Students**
   ```bash
   GET /api/users?role=student
   ```

2. **View All Agents**
   ```bash
   GET /api/users?role=agent
   ```

3. **Find Unapproved Agents**
   ```bash
   GET /api/users?role=agent&isApproved=false
   ```

4. **View Inactive Users**
   ```bash
   GET /api/users?isActive=false
   ```

5. **Search for Specific User**
   ```bash
   GET /api/users?email=john@example.com
   ```

## Other Routes Still Restricted

Note that other user management routes still require admin level:

| Route | Method | Required Role |
|-------|--------|---------------|
| GET /api/users | GET | **Operations+** (Updated) |
| GET /api/users/:id | GET | Any (own profile) or Admin+ |
| POST /api/users | POST | Admin+ |
| PUT /api/users/:id | PUT | Any (own profile) or Admin+ |
| DELETE /api/users/:id | DELETE | Admin+ |
| PUT /api/users/:id/approve | PUT | Admin+ |

## Security Considerations

✅ **Safe Changes:**
- Operations users can only **view** users (read-only)
- They cannot create, update, or delete users
- They cannot approve/reject users
- This aligns with their operational responsibilities

⚠️ **Important:**
- Operations users can see all user data including emails
- Ensure operations users are trusted personnel
- Monitor access logs for unusual activity

## Rollback

If you need to revert this change:

```javascript
// Change back to admin only
router.get('/', 
  hasMinimumRole('admin'),  // Revert to admin
  validatePagination,
  validate(getUsersSchema),
  userController.getAllUsers
);
```

## Related Documentation

- `USER_CREDENTIALS.md` - Operations user credentials
- `SEED_OPERATIONS_MANAGER.md` - How to create operations users
- `src/middleware/rbac.js` - Role hierarchy and permissions

## Files Modified

- `src/routes/users.js` - Updated GET /api/users route permission
