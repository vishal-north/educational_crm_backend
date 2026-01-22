# Get Students Created by Agent API

## Overview
This endpoint allows agents to retrieve all students they have created, with filtering and pagination support.

## Endpoint

### Get Students by Agent
**GET** `/api/users/agents/:agentId/students`

Retrieves all students created by a specific agent.

#### Authentication
- **Required**: Yes (JWT token)
- **Roles**: `agent`, `operations`, `manager`, `admin`, `superadmin`

#### URL Parameters
- `agentId` (required): The ID of the agent whose students you want to retrieve

#### Query Parameters
- `page` (optional): Page number for pagination (default: 1)
- `limit` (optional): Number of results per page (default: 10)
- `search` (optional): Search by student name or email
- `isActive` (optional): Filter by active status (true/false)

#### Authorization Rules
1. **Agents**: Can only view their own students (agentId must match authenticated user)
2. **Operations/Manager/Admin/Superadmin**: Can view any agent's students

#### Response (Success - 200)
```json
{
  "success": true,
  "message": "Students retrieved successfully",
  "data": {
    "students": [
      {
        "_id": "student_id_1",
        "firstName": "John",
        "lastName": "Doe",
        "name": "John Doe",
        "email": "john@example.com",
        "role": {
          "_id": "role_id",
          "name": "student"
        },
        "profile": {
          "phone": "1234567890",
          "dateOfBirth": "2000-01-01T00:00:00.000Z",
          "nationality": "USA",
          "address": {
            "street": "123 Main St",
            "city": "New York",
            "state": "NY",
            "postalCode": "10001",
            "country": "USA"
          },
          "academicInfo": {
            "currentEducationLevel": "High School",
            "institution": "Test High School",
            "graduationYear": "2020",
            "gpa": "3.5"
          },
          "documentStatus": {
            "passport": {
              "uploaded": true,
              "documentId": "doc_id",
              "uploadedAt": "2026-01-15T10:00:00.000Z"
            },
            "academicTranscript": {
              "uploaded": false
            }
          }
        },
        "isActive": true,
        "isApproved": true,
        "createdAt": "2026-01-15T09:00:00.000Z",
        "updatedAt": "2026-01-15T10:00:00.000Z"
      }
    ],
    "agentInfo": {
      "_id": "agent_id",
      "name": "Agent Name",
      "email": "agent@example.com"
    },
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "pages": 3
    }
  }
}
```


#### Response (Error - 404)
```json
{
  "success": false,
  "error": {
    "type": "NotFoundError",
    "message": "Agent not found"
  }
}
```

#### Response (Error - 403)
```json
{
  "success": false,
  "error": {
    "type": "AuthorizationError",
    "message": "Agents can only view their own students"
  }
}
```

## Usage Examples

### Example 1: Agent Gets Their Own Students

**Request:**
```bash
curl -X GET "http://localhost:5000/api/users/agents/<AGENT_ID>/students?page=1&limit=10" \
  -H "Authorization: Bearer <AGENT_JWT_TOKEN>"
```

**Response:**
```json
{
  "success": true,
  "message": "Students retrieved successfully",
  "data": {
    "students": [...],
    "agentInfo": {
      "_id": "agent_id",
      "name": "John Agent",
      "email": "agent@example.com"
    },
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 5,
      "pages": 1
    }
  }
}
```

### Example 2: Search Students by Name or Email

**Request:**
```bash
curl -X GET "http://localhost:5000/api/users/agents/<AGENT_ID>/students?search=john" \
  -H "Authorization: Bearer <AGENT_JWT_TOKEN>"
```

**What Happens:**
- Searches for students where firstName, lastName, name, or email contains "john" (case-insensitive)
- Returns matching students created by the agent

### Example 3: Filter by Active Status

**Request:**
```bash
curl -X GET "http://localhost:5000/api/users/agents/<AGENT_ID>/students?isActive=true" \
  -H "Authorization: Bearer <AGENT_JWT_TOKEN>"
```

**What Happens:**
- Returns only active students created by the agent

### Example 4: Pagination

**Request:**
```bash
# Get page 2 with 20 results per page
curl -X GET "http://localhost:5000/api/users/agents/<AGENT_ID>/students?page=2&limit=20" \
  -H "Authorization: Bearer <AGENT_JWT_TOKEN>"
```

### Example 5: Admin Views Any Agent's Students

**Request:**
```bash
curl -X GET "http://localhost:5000/api/users/agents/<ANY_AGENT_ID>/students" \
  -H "Authorization: Bearer <ADMIN_JWT_TOKEN>"
```

**What Happens:**
- Admin can view students created by any agent
- No authorization restriction

## Frontend Integration Example

### React Component

```javascript
import { useState, useEffect } from 'react';

const MyStudents = () => {
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const agentId = localStorage.getItem('userId'); // Get from auth context

  useEffect(() => {
    fetchStudents();
  }, [page, search]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        ...(search && { search })
      });

      const response = await fetch(
        `http://localhost:5000/api/users/agents/${agentId}/students?${queryParams}`,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        }
      );

      const result = await response.json();
      
      if (result.success) {
        setStudents(result.data.students);
        setPagination(result.data.pagination);
      } else {
        alert(`Error: ${result.error.message}`);
      }
    } catch (error) {
      alert('Failed to fetch students: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2>My Students</h2>
      
      {/* Search */}
      <input
        type="text"
        placeholder="Search by name or email..."
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1); // Reset to page 1 on search
        }}
      />

      {/* Students List */}
      {loading ? (
        <div>Loading...</div>
      ) : (
        <>
          <div className="students-list">
            {students.map(student => (
              <div key={student._id} className="student-card">
                <h3>{student.name}</h3>
                <p>Email: {student.email}</p>
                <p>Phone: {student.profile?.phone || 'N/A'}</p>
                <p>Status: {student.isActive ? 'Active' : 'Inactive'}</p>
                <p>Created: {new Date(student.createdAt).toLocaleDateString()}</p>
                
                {/* Document Status */}
                <div className="document-status">
                  <h4>Documents:</h4>
                  {Object.entries(student.profile?.documentStatus || {}).map(([type, status]) => (
                    <span key={type}>
                      {type}: {status.uploaded ? '✓' : '✗'}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="pagination">
            <button 
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <span>Page {pagination.page} of {pagination.pages}</span>
            <span>Total: {pagination.total} students</span>
            <button 
              disabled={page === pagination.pages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default MyStudents;
```

## Database Structure

### User Model with createdBy Field

```javascript
{
  "_id": "student_id",
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "role": "role_id",
  "createdBy": "agent_id", // NEW FIELD - References the agent who created this student
  "profile": { ... },
  "isActive": true,
  "isApproved": true,
  "createdAt": "2026-01-15T09:00:00.000Z"
}
```

### Query Behind the Scenes

```javascript
// Find all students created by agent
const students = await User.find({
  createdBy: agentId,
  role: studentRoleId
})
.select('-password -refreshTokens')
.populate('role', 'name')
.sort({ createdAt: -1 });
```

## Benefits

1. **Direct Relationship**: No need to query audit logs
2. **Fast Queries**: Indexed field for optimal performance
3. **Easy Filtering**: Can combine with other filters (active status, search)
4. **Pagination Support**: Handle large numbers of students efficiently
5. **Agent Dashboard**: Perfect for showing "My Students" section

## Use Cases

1. **Agent Dashboard**: Display all students the agent has created
2. **Student Management**: Agent can see and manage their students
3. **Document Tracking**: See which students need documents uploaded
4. **Application Creation**: Select from their students when creating applications
5. **Commission Tracking**: See which students have applications and commissions

## Summary

This endpoint provides a direct way for agents to retrieve all students they've created, with:
- ✅ Fast, indexed queries
- ✅ Pagination support
- ✅ Search functionality
- ✅ Active status filtering
- ✅ Role-based access control
- ✅ Complete student profile data including document status

The `createdBy` field in the User model makes this query efficient and straightforward, eliminating the need to query audit logs.
