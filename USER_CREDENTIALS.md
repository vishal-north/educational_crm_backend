# User Credentials Reference

## Operations User
- **Email:** `operations@example.com`
- **Password:** `operations123`
- **User ID:** `6968b8123bab8b205afe8f5a`
- **Role:** Operations

### Permissions
- ✅ Verify/unverify student documents
- ✅ Approve/reject applications
- ✅ View all agent reports
- ✅ View all students
- ✅ View all applications
- ✅ Manage resources and tasks

### Login Command
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "operations@example.com",
    "password": "operations123"
  }'
```

---

## Manager User
- **Email:** `manager@example.com`
- **Password:** `manager123`
- **User ID:** `6968b8133bab8b205afe8f5d`
- **Role:** Manager

### Permissions
- ✅ Approve/reject applications
- ✅ View all agent reports
- ✅ View all students
- ✅ View all applications
- ✅ Manage users
- ✅ Verify/unverify student documents

### Login Command
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "manager@example.com",
    "password": "manager123"
  }'
```

---

## Agent User (Existing)
- **Email:** `david@gmail.com`
- **Password:** (your existing password)
- **User ID:** `6965eff839c771efe2553e48`
- **Role:** Agent

### Permissions
- ✅ Create students
- ✅ Upload documents for their students
- ✅ Create applications for their students
- ✅ View their own reports only
- ✅ View their own students only

### Login Command
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "david@gmail.com",
    "password": "YOUR_PASSWORD"
  }'
```

---

## Quick Test Commands

### Test Operations User - Verify Document
```bash
# Login first
OPERATIONS_TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"operations@example.com","password":"operations123"}' \
  | jq -r '.data.accessToken')

# Verify a document
curl -X PATCH http://localhost:5000/api/documents/student/{studentId}/verify/passport \
  -H "Authorization: Bearer $OPERATIONS_TOKEN"
```

### Test Manager User - View Agent Report
```bash
# Login first
MANAGER_TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"manager@example.com","password":"manager123"}' \
  | jq -r '.data.accessToken')

# View agent report
curl -X GET http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/overview \
  -H "Authorization: Bearer $MANAGER_TOKEN"
```

### Test Agent User - View Own Report
```bash
# Login first
AGENT_TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"david@gmail.com","password":"YOUR_PASSWORD"}' \
  | jq -r '.data.accessToken')

# View own report
curl -X GET http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/overview \
  -H "Authorization: Bearer $AGENT_TOKEN"
```

---

## Role Comparison

| Feature | Agent | Operations | Manager | Admin | Superadmin |
|---------|-------|------------|---------|-------|------------|
| Create Students | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Own Students | ✅ | - | - | - | - |
| View All Students | ❌ | ✅ | ✅ | ✅ | ✅ |
| Upload Documents | ✅ (own students) | ✅ | ✅ | ✅ | ✅ |
| Verify Documents | ❌ | ✅ | ✅ | ✅ | ✅ |
| Create Applications | ✅ (own students) | ✅ | ✅ | ✅ | ✅ |
| Approve Applications | ❌ | ✅ | ✅ | ✅ | ✅ |
| View Own Reports | ✅ | - | - | - | - |
| View All Reports | ❌ | ✅ | ✅ | ✅ | ✅ |
| Manage Users | ❌ | ❌ | ✅ | ✅ | ✅ |
| Manage System | ❌ | ❌ | ❌ | ✅ | ✅ |

---

## Security Notes

⚠️ **Important:**
- These are development/testing credentials
- Change passwords in production
- Use strong, unique passwords
- Enable 2FA if available
- Rotate credentials regularly

---

## Resetting Passwords

If you need to reset a password, you can use the forgot password endpoint or update directly in MongoDB:

```javascript
// In MongoDB shell
const bcrypt = require('bcryptjs');
const newPassword = await bcrypt.hash('new_password', 12);

db.users.updateOne(
  { email: "operations@example.com" },
  { $set: { password: newPassword } }
)
```

---

## Need More Users?

To create additional operations or manager users, you can:

1. **Modify the seed script** (`src/scripts/seedOperationsManager.js`)
2. **Use the registration endpoint** (if available for these roles)
3. **Create manually in MongoDB** with proper role IDs

---

## Troubleshooting

### "Invalid credentials" error
- Check email and password are correct
- Ensure user is active (`isActive: true`)
- Ensure user is approved (`isApproved: true`)

### "Access denied" error
- Check the user has the correct role
- Verify the JWT token is valid
- Ensure the endpoint allows the user's role

### "User not found" error
- Run the seed script: `npm run seed:ops-manager`
- Check MongoDB connection
- Verify the user exists in the database
