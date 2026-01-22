# Commission API Quick Reference

## Base URL
```
http://localhost:5000/api/commissions
```

## Endpoints

### 1. List Commissions
```http
GET /api/commissions
Authorization: Bearer {token}
```

**Query Params:**
- `agent={agentId}` - Filter by agent
- `status=pending|paid` - Filter by status
- `isApproved=true|false` - Filter by approval
- `page={number}` - Page number
- `limit={number}` - Items per page

**Who can access:** Agent (own only), Operations+, Manager+, Admin+, Superadmin

---

### 2. Get Commission Details
```http
GET /api/commissions/:id
Authorization: Bearer {token}
```

**Who can access:** Agent (own only), Operations+, Manager+, Admin+, Superadmin

---

### 3. Approve Commission
```http
PATCH /api/commissions/:id/approve
Authorization: Bearer {token}
```

**Who can access:** Manager, Admin, Superadmin

**Response:**
```json
{
  "success": true,
  "message": "Commission approved successfully",
  "data": {
    "isApproved": true,
    "approvedBy": { "name": "Manager Name" },
    "approvedAt": "2026-01-16T..."
  }
}
```

---

### 4. Update Status (Mark as Paid)
```http
PATCH /api/commissions/:id/status
Authorization: Bearer {token}
Content-Type: application/json

{
  "status": "paid"
}
```

**Who can access:** Admin, Superadmin

**Requirements:**
- Commission MUST be approved first (`isApproved: true`)

**Response:**
```json
{
  "success": true,
  "message": "Commission status updated successfully",
  "data": {
    "status": "paid",
    "isApproved": true
  }
}
```

---

## Common Use Cases

### Get Unapproved Commissions (Manager)
```bash
GET /api/commissions?isApproved=false&status=pending
```

### Get Agent's Commissions (Agent)
```bash
GET /api/commissions
# Automatically filtered to agent's own commissions
```

### Approve Commission (Manager)
```bash
PATCH /api/commissions/6969cacc8cbc3e8cda86bb45/approve
```

### Mark as Paid (Admin)
```bash
PATCH /api/commissions/6969cacc8cbc3e8cda86bb45/status
Body: {"status": "paid"}
```

---

## Error Responses

### Commission Not Approved
```json
{
  "success": false,
  "error": {
    "type": "ValidationError",
    "message": "Commission must be approved before marking as paid"
  }
}
```

### Already Approved
```json
{
  "success": false,
  "error": {
    "type": "ValidationError",
    "message": "Commission is already approved"
  }
}
```

### Access Denied
```json
{
  "success": false,
  "error": {
    "type": "AuthorizationError",
    "message": "Access denied"
  }
}
```

---

## Workflow

```
┌─────────────────────────────────────────────────┐
│ 1. Application Approved                         │
│    → Commission Created                         │
│    → isApproved: false, status: 'pending'       │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│ 2. Manager Approves                             │
│    → PATCH /commissions/:id/approve             │
│    → isApproved: true                           │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│ 3. Admin Marks as Paid                          │
│    → PATCH /commissions/:id/status              │
│    → status: 'paid'                             │
└─────────────────────────────────────────────────┘
```

---

## Test Users

| Role | Email | Password |
|------|-------|----------|
| Manager | manager@example.com | manager123 |
| Operations | operations@example.com | operations123 |

---

## Related Reports

### Agent Revenue Report
```
GET /api/reports/agent/:agentId/revenue
```
Shows: `approvedCommissions`, `unapprovedCommissions`

### Operations Revenue Report
```
GET /api/reports/operations/revenue
```
Shows: System-wide approval statistics

---

## Quick Test

```bash
# 1. Login as manager
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"manager@example.com","password":"manager123"}'

# 2. Get commissions
curl http://localhost:5000/api/commissions \
  -H "Authorization: Bearer YOUR_TOKEN"

# 3. Approve one
curl -X PATCH http://localhost:5000/api/commissions/COMMISSION_ID/approve \
  -H "Authorization: Bearer YOUR_TOKEN"
```
