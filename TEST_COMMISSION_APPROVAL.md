# Testing Commission Approval Workflow

## Prerequisites
- Server running on port 5000
- Manager user: `manager@example.com` / `manager123`
- Admin user credentials available
- At least one agent with approved applications

## Test 1: View Commissions

### As Manager
```bash
# Login as manager
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "manager@example.com",
    "password": "manager123"
  }'

# Save the token from response

# Get all commissions
curl -X GET "http://localhost:5000/api/commissions?limit=20" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get unapproved commissions only
curl -X GET "http://localhost:5000/api/commissions?isApproved=false" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get approved commissions only
curl -X GET "http://localhost:5000/api/commissions?isApproved=true" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Test 2: Approve Commission

### As Manager
```bash
# Get a commission ID from the list above (one with isApproved: false)
COMMISSION_ID="paste_commission_id_here"

# Approve the commission
curl -X PATCH "http://localhost:5000/api/commissions/$COMMISSION_ID/approve" \
  -H "Authorization: Bearer YOUR_MANAGER_TOKEN"

# Expected Response:
# {
#   "success": true,
#   "message": "Commission approved successfully",
#   "data": {
#     "_id": "...",
#     "isApproved": true,
#     "approvedBy": { "name": "Manager Name", "email": "manager@example.com" },
#     "approvedAt": "2026-01-16T..."
#   }
# }
```

## Test 3: Try to Approve Already Approved Commission (Should Fail)

```bash
# Try to approve the same commission again
curl -X PATCH "http://localhost:5000/api/commissions/$COMMISSION_ID/approve" \
  -H "Authorization: Bearer YOUR_MANAGER_TOKEN"

# Expected Response:
# {
#   "success": false,
#   "error": {
#     "type": "ValidationError",
#     "message": "Commission is already approved"
#   }
# }
```

## Test 4: Try to Mark Unapproved Commission as Paid (Should Fail)

### As Admin
```bash
# Login as admin (use your admin credentials)
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "admin_password"
  }'

# Get an unapproved commission ID
curl -X GET "http://localhost:5000/api/commissions?isApproved=false&limit=1" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"

UNAPPROVED_COMMISSION_ID="paste_unapproved_commission_id"

# Try to mark as paid (should fail)
curl -X PATCH "http://localhost:5000/api/commissions/$UNAPPROVED_COMMISSION_ID/status" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "paid"}'

# Expected Response:
# {
#   "success": false,
#   "error": {
#     "type": "ValidationError",
#     "message": "Commission must be approved before marking as paid"
#   }
# }
```

## Test 5: Complete Workflow (Approve then Pay)

### Step 1: Manager Approves
```bash
# Get an unapproved commission
curl -X GET "http://localhost:5000/api/commissions?isApproved=false&status=pending&limit=1" \
  -H "Authorization: Bearer YOUR_MANAGER_TOKEN"

COMMISSION_ID="paste_commission_id"

# Approve it
curl -X PATCH "http://localhost:5000/api/commissions/$COMMISSION_ID/approve" \
  -H "Authorization: Bearer YOUR_MANAGER_TOKEN"
```

### Step 2: Admin Marks as Paid
```bash
# Now mark as paid (should succeed)
curl -X PATCH "http://localhost:5000/api/commissions/$COMMISSION_ID/status" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "paid"}'

# Expected Response:
# {
#   "success": true,
#   "message": "Commission status updated successfully",
#   "data": {
#     "_id": "...",
#     "status": "paid",
#     "isApproved": true,
#     "approvedBy": { "name": "Manager Name" }
#   }
# }
```

## Test 6: Verify in Reports

### Agent Revenue Report
```bash
# Get agent ID from commission
AGENT_ID="paste_agent_id"

# Get agent revenue report
curl -X GET "http://localhost:5000/api/reports/agent/$AGENT_ID/revenue" \
  -H "Authorization: Bearer YOUR_MANAGER_TOKEN"

# Check that summary includes:
# - approvedCommissions
# - unapprovedCommissions
# And each commission shows:
# - isApproved
# - approvedBy
# - approvedAt
```

### Operations Revenue Report
```bash
# Get operations revenue report
curl -X GET "http://localhost:5000/api/reports/operations/revenue" \
  -H "Authorization: Bearer YOUR_MANAGER_TOKEN"

# Check that summary includes:
# - approvedCommissions
# - unapprovedCommissions
```

## Test 7: Agent Cannot Approve (Should Fail)

### As Agent
```bash
# Login as agent
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "david@gmail.com",
    "password": "agent_password"
  }'

# Try to approve commission (should fail with 403)
curl -X PATCH "http://localhost:5000/api/commissions/$COMMISSION_ID/approve" \
  -H "Authorization: Bearer YOUR_AGENT_TOKEN"

# Expected Response:
# {
#   "success": false,
#   "error": {
#     "type": "AuthorizationError",
#     "message": "Access denied"
#   }
# }
```

## Test 8: Operations Can View But Not Approve

### As Operations
```bash
# Login as operations
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "operations@example.com",
    "password": "operations123"
  }'

# Can view all commissions (should succeed)
curl -X GET "http://localhost:5000/api/commissions" \
  -H "Authorization: Bearer YOUR_OPERATIONS_TOKEN"

# Cannot approve (should fail with 403)
curl -X PATCH "http://localhost:5000/api/commissions/$COMMISSION_ID/approve" \
  -H "Authorization: Bearer YOUR_OPERATIONS_TOKEN"
```

## Test 9: Check Audit Logs

```bash
# Get audit logs for commission approvals
curl -X GET "http://localhost:5000/api/logs/audit?action=COMMISSION_APPROVED" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"

# Get audit logs for commission status updates
curl -X GET "http://localhost:5000/api/logs/audit?action=COMMISSION_STATUS_UPDATED" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

## Expected Database State

After running all tests, check MongoDB:

```javascript
// In MongoDB shell or Compass
db.commissions.find({}).pretty()

// Should see commissions with:
{
  _id: ObjectId("..."),
  agent: ObjectId("..."),
  application: ObjectId("..."),
  amount: 7750,
  status: "paid",  // or "pending"
  isApproved: true,  // or false
  approvedBy: ObjectId("..."),  // if approved
  approvedAt: ISODate("..."),  // if approved
  createdAt: ISODate("..."),
  updatedAt: ISODate("...")
}
```

## Quick Test Summary

1. ✅ Manager can view all commissions
2. ✅ Manager can approve commissions
3. ✅ Cannot approve already approved commission
4. ✅ Cannot mark unapproved commission as paid
5. ✅ Admin can mark approved commission as paid
6. ✅ Reports show approval status
7. ✅ Agent cannot approve commissions
8. ✅ Operations can view but not approve
9. ✅ Audit logs track all actions

## Troubleshooting

### Error: "Route not found"
- Make sure server is restarted after adding new routes
- Check that commission routes are registered in `src/app.js`

### Error: "Invalid ID format"
- Ensure commission ID is exactly 24 hexadecimal characters
- Copy ID directly from API response

### Error: "Access denied"
- Check that you're using the correct role's token
- Manager+ for approval, Admin+ for status updates

### Error: "Commission not found"
- Verify commission ID exists in database
- Check that you have at least one approved application with commission
