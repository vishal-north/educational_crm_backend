# Fix: Report Routes 404 Error

## Problem
Getting 404 error: `Route GET /reports/agent/... not found`

## Solutions

### Solution 1: Restart the Server (REQUIRED)
The new report routes won't be available until you restart the server.

```bash
# Stop the current server (Ctrl+C)
# Then restart it
npm start
# or
node src/app.js
```

### Solution 2: Use Correct URL
Make sure you're using `/api/reports/...` not `/reports/...`

**❌ Wrong:**
```bash
GET http://localhost:5000/reports/agent/6965eff839c771efe2553e48/overview
```

**✅ Correct:**
```bash
GET http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/overview
```

## Test After Restart

### 1. Check Server is Running
```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "success": true,
  "message": "Educational CRM API is running",
  "timestamp": "..."
}
```

### 2. Test Report Endpoint
```bash
curl -X GET "http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/overview" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Verify Routes are Loaded

Check server console output when starting. You should see:
```
Educational CRM API server running on port 5000
```

If you see any errors during startup, they will appear in the console.

## Common Issues

### Issue 1: Module Not Found
If you see `Cannot find module './routes/reports'`:
- Make sure `src/routes/reports.js` exists
- Check the file path is correct
- Restart the server

### Issue 2: Syntax Error
If you see syntax errors:
- Check `src/routes/reports.js` for any typos
- Check `src/controllers/reportController.js` for any typos
- Check `src/services/reportService.js` for any typos

### Issue 3: Still Getting 404
If you're still getting 404 after restart:

1. Check the exact URL you're using:
   ```bash
   # Should be:
   http://localhost:5000/api/reports/agent/...
   
   # NOT:
   http://localhost:5000/reports/agent/...
   ```

2. Check if the server is actually running on port 5000:
   ```bash
   curl http://localhost:5000/health
   ```

3. Check server logs for any errors

4. Verify the route file exists:
   ```bash
   ls -la src/routes/reports.js
   ```

## Quick Test Commands

After restarting the server, test all 4 report endpoints:

```bash
# Replace YOUR_TOKEN with your actual JWT token
TOKEN="YOUR_TOKEN_HERE"
AGENT_ID="6965eff839c771efe2553e48"

# Test 1: Overview Report
curl -X GET "http://localhost:5000/api/reports/agent/$AGENT_ID/overview" \
  -H "Authorization: Bearer $TOKEN"

# Test 2: Student Report
curl -X GET "http://localhost:5000/api/reports/agent/$AGENT_ID/students" \
  -H "Authorization: Bearer $TOKEN"

# Test 3: Revenue Report
curl -X GET "http://localhost:5000/api/reports/agent/$AGENT_ID/revenue" \
  -H "Authorization: Bearer $TOKEN"

# Test 4: Performance Report
curl -X GET "http://localhost:5000/api/reports/agent/$AGENT_ID/performance" \
  -H "Authorization: Bearer $TOKEN"
```

## Expected Success Response

After fixing, you should see responses like:

```json
{
  "success": true,
  "message": "Agent overview report generated successfully",
  "data": {
    "agentId": "6965eff839c771efe2553e48",
    "agentName": "David Agent",
    "reportPeriod": {
      "startDate": "All time",
      "endDate": "Present"
    },
    "summary": {
      "totalStudents": 0,
      "totalApplications": 0,
      "approvedApplications": 0,
      "pendingApplications": 0,
      "rejectedApplications": 0,
      "successRate": "0%"
    },
    "revenue": {
      "totalCommissions": 0,
      "paidCommissions": 0,
      "pendingCommissions": 0,
      "currency": "USD"
    },
    "generatedAt": "2026-01-15T09:40:00.000Z"
  }
}
```

Note: If you have no students/applications yet, the numbers will be 0, which is expected.

## Troubleshooting Checklist

- [ ] Server has been restarted
- [ ] Using correct URL: `/api/reports/...`
- [ ] Server is running on port 5000
- [ ] `src/routes/reports.js` file exists
- [ ] `src/controllers/reportController.js` file exists
- [ ] `src/services/reportService.js` file exists
- [ ] No syntax errors in console
- [ ] Using valid JWT token
- [ ] Agent ID is correct

## Still Having Issues?

If you're still having problems after trying all the above:

1. Check if there are any errors in the server console
2. Verify the files were created correctly:
   ```bash
   ls -la src/routes/reports.js
   ls -la src/controllers/reportController.js
   ls -la src/services/reportService.js
   ```
3. Check if app.js has the report routes registered:
   ```bash
   grep "reportRoutes" src/app.js
   ```
   Should show:
   ```
   const reportRoutes = require('./routes/reports');
   app.use('/api/reports', reportRoutes);
   ```
