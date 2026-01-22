# Testing Agent Reports API

## Prerequisites
1. Server running on port 5000
2. Agent user logged in (david@gmail.com)
3. Agent ID: `6965eff839c771efe2553e48`
4. Some students, applications, and commissions in the database

## Test Scenarios

### Test 1: Overview Report (All Time)
```bash
curl -X GET "http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/overview" \
  -H "Authorization: Bearer <agent_token>"
```

**Expected Response:**
- Summary with total students, applications, and commissions
- Success rate percentage
- Revenue breakdown (total, paid, pending)

### Test 2: Overview Report (Date Range)
```bash
curl -X GET "http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/overview?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <agent_token>"
```

**Expected Response:**
- Same structure as Test 1
- Data filtered by date range
- reportPeriod shows the specified dates

### Test 3: Student Report (All Students)
```bash
curl -X GET "http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/students" \
  -H "Authorization: Bearer <agent_token>"
```

**Expected Response:**
- List of all students created by the agent
- Each student includes:
  - Basic info (name, email, phone, nationality)
  - Document status (uploaded, verified, completion rate)
  - Applications with status
  - Total and approved application counts

### Test 4: Student Report (Filtered)
```bash
# Filter by nationality
curl -X GET "http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/students?nationality=India" \
  -H "Authorization: Bearer <agent_token>"

# Filter by study level
curl -X GET "http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/students?studyLevel=Master" \
  -H "Authorization: Bearer <agent_token>"

# Filter by both
curl -X GET "http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/students?nationality=India&studyLevel=Master" \
  -H "Authorization: Bearer <agent_token>"
```

**Expected Response:**
- Filtered list of students matching criteria
- Same structure as Test 3

### Test 5: Revenue Report (All Time)
```bash
curl -X GET "http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/revenue" \
  -H "Authorization: Bearer <agent_token>"
```

**Expected Response:**
- Summary with total earned, paid, and pending amounts
- Monthly breakdown of commissions
- Detailed commission list with:
  - Student name
  - Course and university
  - Amount and status
  - Earned and paid dates

### Test 6: Revenue Report (Date Range)
```bash
# Last 3 months
curl -X GET "http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/revenue?startDate=2024-10-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <agent_token>"
```

**Expected Response:**
- Same structure as Test 5
- Data filtered by date range

### Test 7: Performance Report (All Time)
```bash
curl -X GET "http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/performance" \
  -H "Authorization: Bearer <agent_token>"
```

**Expected Response:**
- Overall performance metrics (success rate, rejection rate)
- University performance breakdown
- Country performance breakdown
- Monthly trend analysis

### Test 8: Performance Report (Date Range)
```bash
curl -X GET "http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/performance?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <agent_token>"
```

**Expected Response:**
- Same structure as Test 7
- Data filtered by date range

### Test 9: Authorization - Agent Viewing Another Agent's Report
```bash
# Try to view another agent's report (should fail)
curl -X GET "http://localhost:5000/api/reports/agent/ANOTHER_AGENT_ID/overview" \
  -H "Authorization: Bearer <agent_token>"
```

**Expected Response:**
```json
{
  "success": false,
  "error": {
    "type": "AuthorizationError",
    "message": "Agents can only view their own reports"
  }
}
```

### Test 10: Authorization - Operations User Viewing Any Report
```bash
# Operations user can view any agent's report
curl -X GET "http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/overview" \
  -H "Authorization: Bearer <operations_token>"
```

**Expected Response:**
- Success with report data
- Operations users can view any agent's reports

### Test 11: Invalid Agent ID
```bash
curl -X GET "http://localhost:5000/api/reports/agent/invalid_id/overview" \
  -H "Authorization: Bearer <agent_token>"
```

**Expected Response:**
```json
{
  "success": false,
  "error": {
    "type": "NotFoundError",
    "message": "Agent not found"
  }
}
```

### Test 12: No Authentication
```bash
curl -X GET "http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/overview"
```

**Expected Response:**
```json
{
  "success": false,
  "error": {
    "type": "AuthenticationError",
    "message": "Authentication required"
  }
}
```

## Verification Checklist

### Overview Report
- [ ] Shows correct total students count
- [ ] Shows correct total applications count
- [ ] Shows correct application status breakdown
- [ ] Calculates success rate correctly
- [ ] Shows correct commission totals
- [ ] Date range filtering works
- [ ] All-time data works (no date params)

### Student Report
- [ ] Lists all students created by agent
- [ ] Shows correct document status
- [ ] Shows correct application count per student
- [ ] Nationality filter works
- [ ] Study level filter works
- [ ] Combined filters work
- [ ] Document completion rate is accurate

### Revenue Report
- [ ] Shows correct total earned amount
- [ ] Shows correct paid vs pending breakdown
- [ ] Monthly breakdown is accurate
- [ ] Commission details include all required fields
- [ ] Date range filtering works
- [ ] Commissions are sorted by date (newest first)

### Performance Report
- [ ] Overall metrics are accurate
- [ ] University performance breakdown is correct
- [ ] Country performance breakdown is correct
- [ ] Success rates are calculated correctly
- [ ] Monthly trend shows correct data
- [ ] Date range filtering works

### Authorization
- [ ] Agents can view their own reports
- [ ] Agents cannot view other agents' reports
- [ ] Operations users can view any agent's reports
- [ ] Manager users can view any agent's reports
- [ ] Admin users can view any agent's reports
- [ ] Unauthenticated requests are rejected

### Error Handling
- [ ] Invalid agent ID returns 404
- [ ] Missing authentication returns 401
- [ ] Unauthorized access returns 403
- [ ] Invalid date format is handled gracefully

## Sample Data Setup

If you need to create test data:

```javascript
// Create test student
POST /api/users/students
{
  "firstName": "Test",
  "lastName": "Student",
  "email": "test@example.com",
  "password": "password123",
  // ... other fields
}

// Create test application
POST /api/applications
{
  "student": "<student_id>",
  "course": "<course_id>"
}

// Approve application (as operations user)
PATCH /api/applications/<application_id>/status
{
  "status": "approved"
}
// This will automatically create a commission
```

## Performance Testing

Test with large datasets:

```bash
# Create 100 students
# Create 200 applications
# Generate reports and measure response time

# Expected response times:
# - Overview Report: < 500ms
# - Student Report: < 1000ms (depends on student count)
# - Revenue Report: < 500ms
# - Performance Report: < 1000ms
```

## Frontend Integration

Example React/JavaScript code:

```javascript
// Fetch overview report
const fetchOverviewReport = async (agentId, startDate, endDate) => {
  const params = new URLSearchParams();
  if (startDate) params.append('startDate', startDate);
  if (endDate) params.append('endDate', endDate);
  
  const response = await fetch(
    `http://localhost:5000/api/reports/agent/${agentId}/overview?${params}`,
    {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }
  );
  
  const data = await response.json();
  return data.data;
};

// Fetch student report with filters
const fetchStudentReport = async (agentId, filters = {}) => {
  const params = new URLSearchParams(filters);
  
  const response = await fetch(
    `http://localhost:5000/api/reports/agent/${agentId}/students?${params}`,
    {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }
  );
  
  const data = await response.json();
  return data.data;
};
```
