# Manager Reports - Complete Guide

## Overview
Managers have access to comprehensive reports covering all aspects of the system. All reports support date range filtering and provide detailed analytics.

## Available Reports

### 1. System Overview Report
**Endpoint:** `GET /api/reports/operations/system`

**Description:** Complete system health and statistics overview

**Query Parameters:**
- `startDate` (optional): Filter from date (YYYY-MM-DD)
- `endDate` (optional): Filter to date (YYYY-MM-DD)

**Response Includes:**
- **Users Statistics:**
  - Total users
  - Total students
  - Total agents
  - Active users count

- **Applications Statistics:**
  - Total applications
  - Approved applications
  - Pending applications
  - Rejected applications
  - In-progress applications
  - Success rate percentage

- **Revenue Statistics:**
  - Total revenue
  - Paid revenue
  - Pending revenue
  - Currency

- **Documents Statistics:**
  - Total uploaded documents
  - Total verified documents
  - Pending verification count
  - Verification rate percentage

**Example Request:**
```bash
GET /api/reports/operations/system?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer YOUR_MANAGER_TOKEN
```

**Example Response:**
```json
{
  "reportType": "System Overview",
  "reportPeriod": {
    "startDate": "2024-01-01",
    "endDate": "2024-12-31"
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
    "userId": "...",
    "name": "Manager Name",
    "role": "manager"
  }
}
```

---

### 2. Applications Report
**Endpoint:** `GET /api/reports/operations/applications`

**Description:** Detailed view of all applications with filtering and breakdowns

**Query Parameters:**
- `status` (optional): Filter by status (approved, pending, rejected, in_progress)
- `agent` (optional): Filter by agent ID
- `startDate` (optional): Filter from date
- `endDate` (optional): Filter to date

**Response Includes:**
- **Summary:**
  - Total applications
  - Breakdown by status
  - Top 10 countries

- **Agent Breakdown:**
  - Applications per agent
  - Approved/pending/rejected counts per agent

- **Detailed Application List:**
  - Student name and email
  - Student nationality
  - Agent name
  - Course name
  - University name and country
  - Application status
  - Applied date
  - Last updated date

**Example Request:**
```bash
GET /api/reports/operations/applications?status=approved&startDate=2024-01-01
Authorization: Bearer YOUR_MANAGER_TOKEN
```

**Use Cases:**
- Track all applications across the system
- Monitor agent performance
- Identify popular destinations
- Filter by status for workflow management

---

### 3. Document Verification Report
**Endpoint:** `GET /api/reports/operations/documents`

**Description:** Track document verification workload and status

**Query Parameters:** None

**Response Includes:**
- **Summary:**
  - Total documents uploaded
  - Total documents verified
  - Total pending verification
  - Verification rate percentage
  - Students with pending documents count

- **Document Type Breakdown:**
  - Passport: uploaded/verified/pending
  - Academic Transcript: uploaded/verified/pending
  - English Certificate: uploaded/verified/pending
  - Recommendation Letter: uploaded/verified/pending
  - Personal Statement: uploaded/verified/pending

- **Students with Pending Documents:**
  - Student ID, name, email
  - Registration date
  - List of pending document types
  - Pending count

**Example Request:**
```bash
GET /api/reports/operations/documents
Authorization: Bearer YOUR_MANAGER_TOKEN
```

**Use Cases:**
- Prioritize document verification workload
- Identify students with incomplete documentation
- Track verification team performance
- Monitor document submission rates

---

### 4. Agent Performance Comparison Report
**Endpoint:** `GET /api/reports/operations/agents`

**Description:** Compare performance across all agents in the system

**Query Parameters:**
- `startDate` (optional): Filter from date
- `endDate` (optional): Filter to date

**Response Includes:**
- **Per Agent Metrics:**
  - Agent ID, name, email
  - Active status
  - Join date
  - Total students recruited
  - Applications (total, approved, rejected, success rate)
  - Revenue (total, paid, pending)

- **System Averages:**
  - Average applications per agent
  - Average success rate
  - Average revenue per agent

- **Rankings:**
  - Top performers by applications
  - Top performers by success rate
  - Top performers by revenue

**Example Request:**
```bash
GET /api/reports/operations/agents?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer YOUR_MANAGER_TOKEN
```

**Use Cases:**
- Identify top-performing agents
- Identify agents needing support
- Set performance benchmarks
- Calculate bonuses and incentives
- Monitor team productivity

---

### 5. Revenue Report
**Endpoint:** `GET /api/reports/operations/revenue`

**Description:** System-wide revenue and commission tracking

**Query Parameters:**
- `startDate` (optional): Filter from date
- `endDate` (optional): Filter to date

**Response Includes:**
- **Summary:**
  - Total revenue
  - Paid revenue
  - Pending revenue
  - Total commissions count
  - Paid commissions count
  - Pending commissions count
  - Approved commissions count
  - Unapproved commissions count
  - Currency

- **Monthly Breakdown:**
  - Revenue per month
  - Paid vs pending per month
  - Commission count per month

- **Agent Breakdown:**
  - Revenue per agent
  - Paid vs pending per agent
  - Commission count per agent

- **Recent Commissions (last 50):**
  - Commission ID
  - Amount
  - Status
  - Approval status
  - Approved by (name, email)
  - Approved date
  - Agent name
  - Student name
  - Course name
  - University name
  - Created date

**Example Request:**
```bash
GET /api/reports/operations/revenue?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer YOUR_MANAGER_TOKEN
```

**Use Cases:**
- Track total system revenue
- Monitor commission approval workflow
- Identify revenue trends
- Calculate agent payouts
- Financial forecasting

---

### 6. Agent-Specific Reports
Managers can also access individual agent reports:

#### 6.1 Agent Overview Report
**Endpoint:** `GET /api/reports/agent/:agentId/overview`

**Description:** Summary statistics for a specific agent

**Response Includes:**
- Total students
- Total applications (approved, pending, rejected)
- Success rate
- Total commissions (paid, pending, approved, unapproved)

#### 6.2 Agent Student Report
**Endpoint:** `GET /api/reports/agent/:agentId/students`

**Description:** Detailed list of all students for a specific agent

**Query Parameters:**
- `nationality` (optional): Filter by nationality
- `studyLevel` (optional): Filter by study level

**Response Includes:**
- Student details (name, email, phone, nationality)
- Document completion status
- Applications per student
- Registration date

#### 6.3 Agent Revenue Report
**Endpoint:** `GET /api/reports/agent/:agentId/revenue`

**Description:** Detailed commission breakdown for a specific agent

**Query Parameters:**
- `startDate` (optional): Filter from date
- `endDate` (optional): Filter to date

**Response Includes:**
- Total earned, paid, pending amounts
- Monthly breakdown
- Detailed commission list with approval status

#### 6.4 Agent Performance Report
**Endpoint:** `GET /api/reports/agent/:agentId/performance`

**Description:** Application success rates and trends for a specific agent

**Query Parameters:**
- `startDate` (optional): Filter from date
- `endDate` (optional): Filter to date

**Response Includes:**
- Overall performance metrics
- Performance by university
- Performance by country
- Monthly trends

---

## Quick Reference

### All Manager Report Endpoints

```
# System-wide reports
GET /api/reports/operations/system
GET /api/reports/operations/applications
GET /api/reports/operations/documents
GET /api/reports/operations/agents
GET /api/reports/operations/revenue

# Agent-specific reports
GET /api/reports/agent/:agentId/overview
GET /api/reports/agent/:agentId/students
GET /api/reports/agent/:agentId/revenue
GET /api/reports/agent/:agentId/performance
```

### Common Query Parameters

All reports support:
- `startDate`: YYYY-MM-DD format
- `endDate`: YYYY-MM-DD format

Additional filters vary by report (see individual sections above).

---

## Usage Examples

### Example 1: Monthly Performance Review
```bash
# Get system overview for last month
GET /api/reports/operations/system?startDate=2024-12-01&endDate=2024-12-31

# Get agent comparison for last month
GET /api/reports/operations/agents?startDate=2024-12-01&endDate=2024-12-31

# Get revenue report for last month
GET /api/reports/operations/revenue?startDate=2024-12-01&endDate=2024-12-31
```

### Example 2: Agent Performance Review
```bash
# Get specific agent's overview
GET /api/reports/agent/6965eff839c771efe2553e48/overview

# Get agent's students
GET /api/reports/agent/6965eff839c771efe2553e48/students

# Get agent's revenue
GET /api/reports/agent/6965eff839c771efe2553e48/revenue?startDate=2024-01-01

# Get agent's performance metrics
GET /api/reports/agent/6965eff839c771efe2553e48/performance
```

### Example 3: Document Verification Workflow
```bash
# Get document verification report
GET /api/reports/operations/documents

# This shows:
# - How many documents need verification
# - Which students have pending documents
# - Verification rates by document type
```

### Example 4: Application Tracking
```bash
# Get all pending applications
GET /api/reports/operations/applications?status=pending

# Get all applications for a specific agent
GET /api/reports/operations/applications?agent=6965eff839c771efe2553e48

# Get approved applications in date range
GET /api/reports/operations/applications?status=approved&startDate=2024-01-01&endDate=2024-12-31
```

---

## Authorization

All reports require:
- **Authentication:** Valid JWT token in Authorization header
- **Role:** Manager, Admin, or Superadmin

```bash
Authorization: Bearer YOUR_JWT_TOKEN
```

---

## Response Format

All reports follow this structure:

```json
{
  "reportType": "Report Name",
  "reportPeriod": {
    "startDate": "2024-01-01 or 'All time'",
    "endDate": "2024-12-31 or 'Present'"
  },
  "summary": { /* Key metrics */ },
  "detailedData": { /* Detailed breakdowns */ },
  "generatedAt": "2026-01-16T10:30:00.000Z",
  "generatedBy": {
    "userId": "...",
    "name": "Manager Name",
    "role": "manager"
  }
}
```

---

## Best Practices

1. **Use Date Ranges:** Always specify date ranges for performance reports to get relevant data

2. **Regular Reviews:** Schedule regular report reviews:
   - Daily: Document verification report
   - Weekly: Applications report, Agent performance
   - Monthly: System overview, Revenue report

3. **Export Data:** Save report responses for historical tracking and trend analysis

4. **Filter Strategically:** Use filters to focus on specific areas:
   - Filter by agent for individual reviews
   - Filter by status for workflow management
   - Filter by date for period comparisons

5. **Combine Reports:** Use multiple reports together for comprehensive insights:
   - System overview + Agent comparison = Team performance
   - Applications report + Revenue report = Financial forecasting
   - Document report + Applications report = Bottleneck identification

---

## Need More Reports?

If you need additional reports or custom analytics, let me know what specific data you need and I can create new report endpoints.

Current reports cover:
✅ System health and statistics
✅ Application tracking and analytics
✅ Document verification workflow
✅ Agent performance comparison
✅ Revenue and commission tracking
✅ Individual agent deep-dives
✅ Student management
✅ Trend analysis

What else would you like to track?
