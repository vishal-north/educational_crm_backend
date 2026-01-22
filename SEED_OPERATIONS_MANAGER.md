# Seed Operations and Manager Users

## Quick Start

Run this command to create one operations user and one manager user:

```bash
npm run seed:ops-manager
```

## Created Users

### Operations User
- **Email:** `operations@example.com`
- **Password:** `operations123`
- **Role:** Operations
- **Permissions:** Can verify documents, approve applications, view all reports

### Manager User
- **Email:** `manager@example.com`
- **Password:** `manager123`
- **Role:** Manager
- **Permissions:** Can approve applications, view all reports, manage users

## What the Script Does

1. Connects to MongoDB using your `.env` configuration
2. Finds the operations and manager roles in the database
3. Checks if users already exist (won't create duplicates)
4. Creates the users with hashed passwords
5. Sets them as active and approved

## Prerequisites

Before running the script, make sure:
1. MongoDB is running
2. `.env` file is configured with `MONGODB_URI`
3. Roles have been seeded (student, agent, operations, manager, admin, superadmin)

## Expected Output

```
Connected to MongoDB
Found roles:
- Operations Role ID: 69609e8bea05c85e53017a1a
- Manager Role ID: 69609e8bea05c85e53017a1b
✓ Created operations user: operations@example.com
  - ID: 696xxx...
  - Password: operations123
✓ Created manager user: manager@example.com
  - ID: 696xxx...
  - Password: manager123

=== Seeding Complete ===

You can now login with:
Operations User:
  Email: operations@example.com
  Password: operations123

Manager User:
  Email: manager@example.com
  Password: manager123
```

## If Users Already Exist

If the users already exist, you'll see:
```
Operations user already exists: operations@example.com
Manager user already exists: manager@example.com
```

The script will not create duplicates.

## Testing the Users

### 1. Login as Operations User
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "operations@example.com",
    "password": "operations123"
  }'
```

### 2. Login as Manager User
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "manager@example.com",
    "password": "manager123"
  }'
```

### 3. Test Operations User Permissions

**Verify a document:**
```bash
curl -X PATCH http://localhost:5000/api/documents/student/{userId}/verify/passport \
  -H "Authorization: Bearer <operations_token>"
```

**Approve an application:**
```bash
curl -X PATCH http://localhost:5000/api/applications/{applicationId}/status \
  -H "Authorization: Bearer <operations_token>" \
  -H "Content-Type: application/json" \
  -d '{"status": "approved"}'
```

**View any agent's report:**
```bash
curl -X GET http://localhost:5000/api/reports/agent/{agentId}/overview \
  -H "Authorization: Bearer <operations_token>"
```

### 4. Test Manager User Permissions

**Approve an application:**
```bash
curl -X PATCH http://localhost:5000/api/applications/{applicationId}/status \
  -H "Authorization: Bearer <manager_token>" \
  -H "Content-Type: application/json" \
  -d '{"status": "approved"}'
```

**View any agent's report:**
```bash
curl -X GET http://localhost:5000/api/reports/agent/{agentId}/overview \
  -H "Authorization: Bearer <manager_token>"
```

## Troubleshooting

### Error: "Operations role not found"
This means the roles haven't been seeded yet. You need to seed roles first.

**Solution:** Check if you have a role seeding script and run it first.

### Error: "Cannot connect to MongoDB"
Check your `.env` file and make sure `MONGODB_URI` is correct.

**Example `.env`:**
```
MONGODB_URI=mongodb://localhost:27017/educational_crm
```

### Error: "E11000 duplicate key error"
This means a user with that email already exists. The script should handle this, but if you see this error, you can:
1. Delete the existing user from MongoDB
2. Or use a different email in the script

## Changing Default Passwords

To change the default passwords, edit `src/scripts/seedOperationsManager.js`:

```javascript
// Change these lines:
const hashedPasswordOps = await bcrypt.hash('YOUR_NEW_PASSWORD', 12);
const hashedPasswordMgr = await bcrypt.hash('YOUR_NEW_PASSWORD', 12);
```

## Security Note

⚠️ **Important:** These are default credentials for development/testing only. 

For production:
1. Change the passwords immediately after first login
2. Use strong, unique passwords
3. Consider using environment variables for initial passwords
4. Implement password change on first login

## Deleting Test Users

If you need to delete these users:

```javascript
// In MongoDB shell or Compass
db.users.deleteOne({ email: "operations@example.com" })
db.users.deleteOne({ email: "manager@example.com" })
```

Or using MongoDB Compass:
1. Open the `users` collection
2. Find the users by email
3. Delete them

## Related Scripts

- `npm run seed:admin` - Seed admin user
- `npm run seed:countries-intakes` - Seed countries and intakes
- `npm run seed:ops-manager` - Seed operations and manager users (this script)
