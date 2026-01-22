# Operations Reports API Documentation

## Overview

Operations reports provide comprehensive system-wide analytics and insights for operations staff, managers, and administrators. These reports help monitor system health, track performance, and make data-driven decisions.

## Authorization

All operations reports require one of the following roles:
- `operations`
- `manager`
- `admin`
- `superadmin`

## Available Reports

### 1. System Overview Report

Get overall system statistics and health metrics.

**Endpoint:** `GET /api/reports/operations/system`

**Query Parameters:**
- `startDate` (optional): Filter data from this date (YYYY-MM-DD)
- `endDate` (optional): Filter data until this date (YYYY-MM-DD)

**Example Request:**
```bash
GET /api/reports/operations/system?startDate=2024-01-01&endDate=2024-12-31
```

**Response:**
```json
{
  "success": true,
  "message": "System overview report generated successfully",
  "data": {
    "reportType": "System Overview",
    "reportPeriod": {
      "startDate": "2024-01-01",
      "endDate": "2024-12-31"
    },
    "users": {
      "total": 150,
      "students": 100,
      "agents": 25,
      "active": 140
    },
    "applications": {
      "total": 250,
      "approved": 180,
      "pending": 40,
      "rejected": 20,
      "inProgress": 10,
      "successRate": "72.00%"
    },
    "revenue": {
      "total": 125000,
      "paid": 80000,
      "pending": 45000,
      "currency": "USD"
    },
    "documents": {
      "uploaded": 450,
      "verified": 380,
      "pendingVerification": 70,
      "verificationRate": "84.44%"
    },
    "generatedAt": "2026-01-16T10:00:00.000Z",
    "generatedBy": {
      "userId": "...",
      "name": "Operations User",
      "role": "operations"
    }
  }
}
```

---

### 2. Applications Report

Detailed view of all applications across the system with filtering options.

**Endpoint:** `GET /api/reports/operations/applications`

**Query Parameters:**
- `status` (optional): Filter by status (approved, pending, rejected, in_progress)
- `agent` (optional): Filter by agent ID
- `startDate` (optional): Filter from this date
- `endDate` (optional): Filter until this date

**Example Request:**
```bash
GET /api/reports/operations/applications?status=approved&startDate=2024-01-01
```

**Response:**
```json
{
  "success": true,
  "message": "Applications report generated successfully",
  "data": {
    "reportType": "Applications Report",
    "reportPeriod": {
      "startDate": "2024-01-01",
      "endDate": "Present"
    },
    "filters": {
      "status": "approved"
    },
    "summary": {
      "totalApplications": 180,
      "byStatus": {
        "approved": 180,
        "pending": 0,
        "rejected": 0,
        "inProgress": 0
      },
      "topCountries": [
        { "country": "USA", "count": 50 },
        { "country": "UK", "count": 40 },
        { "country": "Canada", "count": 35 }
      ]
    },
    "agentBreakdown": [
      {
        "agentName": "John Doe",
        "agentEmail": "john@example.com",
        "total": 45,
        "approved": 35,
        "pending": 5,
        "rejected": 5
      }
    ],
    "applications": [
      {
        "applicationId": "...",
        "studentName": "Jane Smith",
        "studentEmail": "jane@example.com",
        "nationality": "USA",
        "agentName": "John Doe",
        "courseName": "Masters of Computer Science",
        "universityName": "MIT",
        "country": "USA",
        "status": "approved",
        "appliedDate": "2024-03-15T10:00:00.000Z",
        "lastUpdated": "2024-03-20T14:30:00.000Z"
      }
    ],
    "generatedAt": "2026-01-16T10:00:00.000Z"
  }
}
```

---

### 3. Document Verification Report

Track document verification workload and status across all students.

**Endpoint:** `GET /api/reports/operations/documents`

**Query Parameters:** None

**Example Request:**
```bash
GET /api/reports/operations/documents
```

**Response:**
```json
{
  "success": true,
  "message": "Document verification report generated successfully",
  "data": {
    "reportType": "Document Verification Report",
    "summary": {
      "totalDocumentsUploaded": 450,
      "totalDocumentsVerified": 380,
      "totalPendingVerification": 70,
      "verificationRate": "84.44%",
      "studentsWithPendingDocs": 25
    },
    "documentTypeBreakdown": {
      "passport": {
        "uploaded": 95,
        "verified": 80,
        "pending": 15
      },
      "academicTranscript": {
        "uploaded": 90,
        "verified": 75,
        "pending": 15
      },
      "englishCertificate": {
        "uploaded": 88,
        "verified": 73,
        "pending": 15
      },
      "recommendationLetter": {
        "uploaded": 89,
        "verified": 76,
        "pending": 13
      },
      "personalStatement": {
        "uploaded": 88,
        "verified": 76,
        "pending": 12
      }
    },
    "studentsWithPendingDocuments": [
      {
        "studentId": "...",
        "studentName": "John Student",
        "studentEmail": "john@example.com",
        "registeredDate": "2024-01-15T10:00:00.000Z",
        "pendingDocuments": ["passport", "academicTranscript"],
        "pendingCount": 2
      }
    ],
    "generatedAt": "2026-01-16T10:00:00.000Z"
  }
}
```

---

### 4. Agent Comparison Report

Compare performance metrics across all agents in the system.

**Endpoint:** `GET /api/reports/operations/agents`

**Query Parameters:**
- `startDate` (optional): Filter from this date
- `endDate` (optional): Filter until this date

**Example Request:**
```bash
GET /api/reports/operations/agents?startDate=2024-01-01
```

**Response:**
```json
{
  "success": true,
  "message": "Agent comparison report generated successfully",
  "data": {
    "reportType": "Agent Performance Comparison",
    "reportPeriod": {
      "startDate": "2024-01-01",
      "endDate": "Present"
    },
    "summary": {
      "totalAgents": 25,
      "activeAgents": 22,
      "averageSuccessRate": "72.50%",
      "totalApplications": 250,
      "totalRevenue": 125000
    },
    "agents": [
      {
        "agentId": "...",
        "agentName": "John Doe",
        "agentEmail": "john@example.com",
        "isActive": true,
        "joinedDate": "2023-06-15T10:00:00.000Z",
        "students": 15,
        "applications": {
          "total": 45,
          "approved": 35,
          "rejected": 5,
          "successRate": "77.78%"
        },
        "revenue": {
          "total": 25000,
          "paid": 15000,
          "pending": 10000
        }
      }
    ],
    "generatedAt": "2026-01-16T10:00:00.000Z"
  }
}
```

---

### 5. Revenue Report

System-wide revenue and commission tracking with detailed breakdowns.

**Endpoint:** `GET /api/reports/operations/revenue`

**Query Parameters:**
- `startDate` (optional): Filter from this date
- `endDate` (optional): Filter until this date

**Example Request:**
```bash
GET /api/reports/operations/revenue?startDate=2024-01-01&endDate=2024-12-31
```

**Response:**
```json
{
  "success": true,
  "message": "Revenue report generated successfully",
  "data": {
    "reportType": "Revenue Report",
    "reportPeriod": {
      "startDate": "2024-01-01",
      "endDate": "2024-12-31"
    },
    "summary": {
      "totalRevenue": 125000,
      "paidRevenue": 80000,
      "pendingRevenue": 45000,
      "totalCommissions": 180,
      "paidCommissions": 120,
      "pendingCommissions": 60,
      "currency": "USD"
    },
    "monthlyBreakdown": [
      {
        "month": "2024-12",
        "total": 15000,
        "paid": 10000,
        "pending": 5000,
        "count": 20
      },
      {
        "month": "2024-11",
        "total": 12000,
        "paid": 8000,
        "pending": 4000,
        "count": 18
      }
    ],
    "agentBreakdown": [
      {
        "agentName": "John Doe",
        "agentEmail": "john@example.com",
        "total": 25000,
        "paid": 15000,
        "pending": 10000,
        "count": 45
      }
    ],
    "recentCommissions": [
      {
        "commissionId": "...",
        "amount": 7750,
        "status": "pending",
        "agentName": "John Doe",
        "studentName": "Jane Smith",
        "courseName": "Masters of Computer Science",
        "universityName": "MIT",
        "createdDate": "2024-12-15T10:00:00.000Z"
      }
    ],
    "generatedAt": "2026-01-16T10:00:00.000Z"
  }
}
```

---

## Use Cases

### For Operations Staff

1. **Daily Monitoring**: Use System Overview Report to check daily metrics
2. **Document Verification**: Use Document Report to prioritize verification work
3. **Application Tracking**: Use Applications Report to monitor application flow

### For Managers

1. **Agent Performance**: Use Agent Comparison Report to evaluate agent performance
2. **Revenue Tracking**: Use Revenue Report to track financial metrics
3. **Strategic Planning**: Use all reports to make data-driven decisions

### For Admins

1. **System Health**: Monitor overall system health and usage
2. **Resource Allocation**: Identify bottlenecks and allocate resources
3. **Trend Analysis**: Track trends over time with date range filters

---

## Error Responses

### Unauthorized Access
```json
{
  "success": false,
  "error": {
    "type": "AuthorizationError",
    "message": "Only operations staff and above can view system reports"
  }
}
```

### Invalid Date Range
```json
{
  "success": false,
  "error": {
    "type": "ValidationError",
    "message": "Invalid date format. Use YYYY-MM-DD"
  }
}
```

---

## Notes

- All monetary values are in USD
- Dates are in ISO 8601 format
- Reports are generated in real-time (not cached)
- Large date ranges may take longer to process
- All reports include metadata about who generated them and when
