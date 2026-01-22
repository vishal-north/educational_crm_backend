# Testing Manager Reports

## Prerequisites
- Server running on port 5000
- Manager credentials: `manager@example.com` / `manager123`

## Quick Test Script

### Step 1: Login as Manager
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "manager@example.com",
    "password": "manager123"
  }'
```

Save the token from the response.

### Step 2: Test All Manager Reports

```bash
# Set your token
TOKEN="paste_your_token_here"

# 1. System Overview Report
echo "=== System Overview Report ==="
curl -X GET "http://localhost:5000/api/reports/operations/system" \
  -H "Authorization: Bearer $TOKEN" | jq

# 2. Applications Report
echo "=== Applications Report ==="
curl -X GET "http://localhost:5000/api/reports/operations/applications" \
  -H "Authorization: Bearer $TOKEN" | jq

# 3. Document Verification Report
echo "=== Document Verification Report ==="
curl -X GET "http://localhost:5000/api/reports/operations/documents" \
  -H "Authorization: Bearer $TOKEN" | jq

# 4. Agent Performance Comparison Report
echo "=== Agent Performance Comparison Report ==="
curl -X GET "http://localhost:5000/api/reports/operations/agents" \
  -H "Authorization: Bearer $TOKEN" | jq

# 5. Revenue Report
echo "=== Revenue Report ==="
curl -X GET "http://localhost:5000/api/reports/operations/revenue" \
  -H "Authorization: Bearer $TOKEN" | jq

# 6. Agent-Specific Reports (replace AGENT_ID with actual agent ID)
AGENT_ID="6965eff839c771efe2553e48"

echo "=== Agent Overview Report ==="
curl -X GET "http://localhost:5000/api/reports/agent/$AGENT_ID/overview" \
  -H "Authorization: Bearer $TOKEN" | jq

echo "=== Agent Student Report ==="
curl -X GET "http://localhost:5000/api/reports/agent/$AGENT_ID/students" \
  -H "Authorization: Bearer $TOKEN" | jq

echo "=== Agent Revenue Report ==="
curl -X GET "http://localhost:5000/api/reports/agent/$AGENT_ID/revenue" \
  -H "Authorization: Bearer $TOKEN" | jq

echo "=== Agent Performance Report ==="
curl -X GET "http://localhost:5000/api/reports/agent/$AGENT_ID/performance" \
  -H "Authorization: Bearer $TOKEN" | jq
```

### Step 3: Test with Date Filters

```bash
# System overview for specific date range
curl -X GET "http://localhost:5000/api/reports/operations/system?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer $TOKEN" | jq

# Applications filtered by status
curl -X GET "http://localhost:5000/api/reports/operations/applications?status=approved" \
  -H "Authorization: Bearer $TOKEN" | jq

# Revenue report for last month
curl -X GET "http://localhost:5000/api/reports/operations/revenue?startDate=2024-12-01&endDate=2024-12-31" \
  -H "Authorization: Bearer $TOKEN" | jq
```

## Expected Results

### All Reports Should Return:
✅ HTTP 200 status
✅ JSON response with report data
✅ `generatedBy` field showing manager details
✅ `generatedAt` timestamp

### System Overview Should Show:
- User counts (total, students, agents, active)
- Application statistics with success rate
- Revenue totals (total, paid, pending)
- Document statistics with verification rate

### Applications Report Should Show:
- Summary with status breakdown
- Top countries
- Agent breakdown
- Detailed application list

### Document Report Should Show:
- Document type breakdown
- Students with pending documents
- Verification rates

### Agent Comparison Should Show:
- List of all agents with metrics
- System averages
- Performance rankings

### Revenue Report Should Show:
- Total revenue breakdown
- Monthly trends
- Agent breakdown
- Recent commissions with approval status

## Troubleshooting

### Error: "Access denied"
- Make sure you're using the manager token
- Check that manager user exists and is active

### Error: "Route not found"
- Verify server is running
- Check that routes are registered in app.js

### Empty Data
- This is normal if you don't have much data in the system
- Reports will show zeros and empty arrays

### Error: "Agent not found"
- Use a valid agent ID from your database
- Get agent IDs from the agent comparison report first

## Quick Verification Checklist

- [ ] Manager can login successfully
- [ ] System overview report returns data
- [ ] Applications report returns data
- [ ] Document report returns data
- [ ] Agent comparison report returns data
- [ ] Revenue report returns data
- [ ] Agent-specific reports work with valid agent ID
- [ ] Date filtering works correctly
- [ ] Status filtering works correctly
- [ ] All reports include `generatedBy` with manager info

## Sample Response Structure

```json
{
  "reportType": "System Overview",
  "reportPeriod": {
    "startDate": "All time",
    "endDate": "Present"
  },
  "users": {
    "total": 150,
    "students": 120,
    "agents": 25,
    "active": 140
  },
  "applications": {
    "total": 300,
    "approved": 180,
    "pending": 80,
    "rejected": 40,
    "inProgress": 0,
    "successRate": "60.00%"
  },
  "revenue": {
    "total": 450000,
    "paid": 300000,
    "pending": 150000,
    "currency": "USD"
  },
  "documents": {
    "uploaded": 500,
    "verified": 350,
    "pendingVerification": 150,
    "verificationRate": "70.00%"
  },
  "generatedAt": "2026-01-16T10:30:00.000Z",
  "generatedBy": {
    "userId": "6968b8133bab8b205afe8f5d",
    "name": "Manager Name",
    "role": "manager"
  }
}
```

## Success!

If all reports return data successfully, your manager reporting system is fully functional! 🎉

Managers now have access to:
- 5 system-wide reports
- 4 agent-specific reports
- Date range filtering
- Status filtering
- Comprehensive analytics
