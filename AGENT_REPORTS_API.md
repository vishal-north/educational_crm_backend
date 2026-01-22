# Agent Reports API Documentation

## Overview
The Agent Reports API provides comprehensive reporting capabilities for agents to track their performance, students, revenue, and overall metrics. All reports support date range filtering and are role-based (agents can only view their own reports, while operations+ can view any agent's reports).

## Endpoints

### 1. Agent Overview Report
Get a summary of agent's overall performance including students, applications, and commissions.

**Endpoint:** `GET /api/reports/agent/:agentId/overview`

**Authorization:** `agent`, `operations`, `manager`, `admin`, `superadmin`

**Query Parameters:**
- `startDate` (optional): Start date for filtering (ISO 8601 format: YYYY-MM-DD)
- `endDate` (optional): End date for filtering (ISO 8601 format: YYYY-MM-DD)

**Example Request:**
```bash
GET /api/reports/agent/6965eff839c771efe2553e48/overview?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "Agent overview report generated successfully",
  "data": {
    "agentId": "6965eff839c771efe2553e48",
    "agentName": "David Agent",
    "agentEmail": "david@gmail.com",
    "reportPeriod": {
      "startDate": "2024-01-01",
      "endDate": "2024-12-31"
    },
    "summary": {
      "totalStudents": 25,
      "totalApplications": 45,
      "approvedApplications": 30,
      "pendingApplications": 10,
      "rejectedApplications": 5,
      "successRate": "66.67%"
    },
    "revenue": {
      "totalCommissions": 15000,
      "paidCommissions": 10000,
      "pendingCommissions": 5000,
      "currency": "USD"
    },
    "generatedAt": "2026-01-15T10:00:00.000Z"
  }
}
```

---

### 2. Agent Student Report
Get detailed information about all students created by the agent, including their applications and document status.

**Endpoint:** `GET /api/reports/agent/:agentId/students`

**Authorization:** `agent`, `operations`, `manager`, `admin`, `superadmin`

**Query Parameters:**
- `nationality` (optional): Filter by student nationality
- `studyLevel` (optional): Filter by study level (Bachelor, Master, PhD, etc.)

**Example Request:**
```bash
GET /api/reports/agent/6965eff839c771efe2553e48/students?nationality=India&studyLevel=Master
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "Agent student report generated successfully",
  "data": {
    "agentId": "6965eff839c771efe2553e48",
    "agentName": "David Agent",
    "totalStudents": 25,
    "students": [
      {
        "studentId": "69688bb4c8b20f4b256e6176",
        "name": "John Doe",
        "email": "john@example.com",
        "phone": "1234567890",
        "nationality": "India",
        "studyLevel": "Master",
        "registeredDate": "2024-06-15T10:00:00.000Z",
        "documents": {
          "uploaded": 5,
          "verified": 3,
          "total": 5,
          "completionRate": "100%"
        },
        "applications": [
          {
            "applicationId": "app123",
            "courseName": "Computer Science",
            "universityName": "Harvard University",
            "country": "USA",
            "status": "approved",
            "appliedDate": "2024-07-01T10:00:00.000Z"
          }
        ],
        "totalApplications": 2,
        "approvedApplications": 1
      }
    ],
    "generatedAt": "2026-01-15T10:00:00.000Z"
  }
}
```

---

### 3. Agent Revenue Report
Get detailed commission breakdown with monthly trends and payment status.

**Endpoint:** `GET /api/reports/agent/:agentId/revenue`

**Authorization:** `agent`, `operations`, `manager`, `admin`, `superadmin`

**Query Parameters:**
- `startDate` (optional): Start date for filtering (ISO 8601 format: YYYY-MM-DD)
- `endDate` (optional): End date for filtering (ISO 8601 format: YYYY-MM-DD)

**Example Request:**
```bash
GET /api/reports/agent/6965eff839c771efe2553e48/revenue?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "Agent revenue report generated successfully",
  "data": {
    "agentId": "6965eff839c771efe2553e48",
    "agentName": "David Agent",
    "reportPeriod": {
      "startDate": "2024-01-01",
      "endDate": "2024-12-31"
    },
    "summary": {
      "totalEarned": 15000,
      "paidAmount": 10000,
      "pendingAmount": 5000,
      "totalCommissions": 30,
      "paidCommissions": 20,
      "pendingCommissions": 10,
      "currency": "USD"
    },
    "monthlyBreakdown": [
      {
        "month": "2024-12",
        "totalCommissions": 2500,
        "paidCommissions": 2000,
        "pendingCommissions": 500,
        "count": 5
      },
      {
        "month": "2024-11",
        "totalCommissions": 3000,
        "paidCommissions": 3000,
        "pendingCommissions": 0,
        "count": 6
      }
    ],
    "commissions": [
      {
        "commissionId": "comm123",
        "amount": 500,
        "status": "paid",
        "studentName": "John Doe",
        "courseName": "Computer Science",
        "universityName": "Harvard University",
        "country": "USA",
        "courseFees": 10000,
        "earnedDate": "2024-12-01T10:00:00.000Z",
        "paidDate": "2024-12-15T10:00:00.000Z"
      }
    ],
    "generatedAt": "2026-01-15T10:00:00.000Z"
  }
}
```

---

### 4. Agent Performance Report
Get detailed performance metrics including success rates by university, country, and monthly trends.

**Endpoint:** `GET /api/reports/agent/:agentId/performance`

**Authorization:** `agent`, `operations`, `manager`, `admin`, `superadmin`

**Query Parameters:**
- `startDate` (optional): Start date for filtering (ISO 8601 format: YYYY-MM-DD)
- `endDate` (optional): End date for filtering (ISO 8601 format: YYYY-MM-DD)

**Example Request:**
```bash
GET /api/reports/agent/6965eff839c771efe2553e48/performance?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "Agent performance report generated successfully",
  "data": {
    "agentId": "6965eff839c771efe2553e48",
    "agentName": "David Agent",
    "reportPeriod": {
      "startDate": "2024-01-01",
      "endDate": "2024-12-31"
    },
    "overallPerformance": {
      "totalApplications": 45,
      "approvedApplications": 30,
      "rejectedApplications": 5,
      "pendingApplications": 8,
      "inProgressApplications": 2,
      "successRate": "66.67%",
      "rejectionRate": "11.11%"
    },
    "universityPerformance": [
      {
        "universityName": "Harvard University",
        "country": "USA",
        "totalApplications": 10,
        "approved": 8,
        "rejected": 1,
        "pending": 1,
        "successRate": "80.00%"
      },
      {
        "universityName": "Oxford University",
        "country": "UK",
        "totalApplications": 8,
        "approved": 5,
        "rejected": 2,
        "pending": 1,
        "successRate": "62.50%"
      }
    ],
    "countryPerformance": [
      {
        "country": "USA",
        "totalApplications": 20,
        "approved": 15,
        "rejected": 3,
        "successRate": "75.00%"
      },
      {
        "country": "UK",
        "totalApplications": 15,
        "approved": 10,
        "rejected": 2,
        "successRate": "66.67%"
      }
    ],
    "monthlyTrend": [
      {
        "month": "2024-12",
        "totalApplications": 5,
        "approved": 4,
        "rejected": 0,
        "pending": 1,
        "successRate": "80.00%"
      },
      {
        "month": "2024-11",
        "totalApplications": 6,
        "approved": 4,
        "rejected": 1,
        "pending": 1,
        "successRate": "66.67%"
      }
    ],
    "generatedAt": "2026-01-15T10:00:00.000Z"
  }
}
```

---

## Authorization Rules

### Agents
- Can only view their own reports
- Must use their own agent ID in the URL
- Attempting to view another agent's report will result in `403 Forbidden`

### Operations, Manager, Admin, Superadmin
- Can view any agent's reports
- Can use any agent ID in the URL

## Error Responses

### 401 Unauthorized
```json
{
  "success": false,
  "error": {
    "type": "AuthenticationError",
    "message": "Authentication required"
  }
}
```

### 403 Forbidden
```json
{
  "success": false,
  "error": {
    "type": "AuthorizationError",
    "message": "Agents can only view their own reports"
  }
}
```

### 404 Not Found
```json
{
  "success": false,
  "error": {
    "type": "NotFoundError",
    "message": "Agent not found"
  }
}
```

## Use Cases

### 1. Agent Dashboard
Use the **Overview Report** to display key metrics on the agent's dashboard:
- Total students registered
- Application success rate
- Total earnings and pending commissions

### 2. Student Management
Use the **Student Report** to:
- View all students with their application status
- Filter students by nationality or study level
- Track document completion rates
- Identify students who need follow-up

### 3. Financial Tracking
Use the **Revenue Report** to:
- Track total earnings and payment status
- View monthly revenue trends
- See commission details for each approved application
- Identify pending payments

### 4. Performance Analysis
Use the **Performance Report** to:
- Analyze success rates by university
- Identify best-performing countries
- Track monthly application trends
- Optimize application strategies based on historical data

## Date Range Filtering

All reports (except Student Report) support date range filtering:

```bash
# Get data for specific month
GET /api/reports/agent/{agentId}/overview?startDate=2024-12-01&endDate=2024-12-31

# Get data for quarter
GET /api/reports/agent/{agentId}/revenue?startDate=2024-10-01&endDate=2024-12-31

# Get data for year
GET /api/reports/agent/{agentId}/performance?startDate=2024-01-01&endDate=2024-12-31

# Get all-time data (omit date parameters)
GET /api/reports/agent/{agentId}/overview
```

## Notes

1. **Data Source**: Reports use audit logs to track student creation, ensuring accurate agent-student relationships
2. **Real-time**: All reports reflect current database state
3. **Performance**: Reports are optimized with database indexes for fast query execution
4. **Currency**: All monetary values are in USD
5. **Timestamps**: All dates are in ISO 8601 format (UTC)
6. **Caching**: Consider implementing caching for frequently accessed reports in production

## Testing

### Test with Agent Token
```bash
# Login as agent
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "david@gmail.com", "password": "password123"}'

# Get overview report (use agent's own ID)
curl -X GET http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/overview \
  -H "Authorization: Bearer <agent_token>"
```

### Test with Operations Token
```bash
# Login as operations user
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "operations@example.com", "password": "password123"}'

# Get any agent's report
curl -X GET http://localhost:5000/api/reports/agent/6965eff839c771efe2553e48/overview \
  -H "Authorization: Bearer <operations_token>"
```
