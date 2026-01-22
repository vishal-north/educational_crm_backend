# Frontend Payload Changes - Quick Reference

## 📤 Request Payloads (What to Send)

### 1. Create Course - POST /api/courses

**Before:**
```json
{
  "name": "Master of Computer Science",
  "university": "507f1f77bcf86cd799439011",
  "description": "Advanced CS program",
  "fees": 25000,
  "duration": "2 years",
  "level": "Masters"
}
```

**After (Add These Optional Fields):**
```json
{
  "name": "Master of Computer Science",
  "university": "507f1f77bcf86cd799439011",
  "description": "Advanced CS program",
  "fees": 25000,
  "duration": "2 years",
  "level": "Masters",
  
  // NEW OPTIONAL FIELDS
  "intake": "507f1f77bcf86cd799439012",
  "applicationStartDate": "2026-02-01T00:00:00Z",
  "applicationEndDate": "2026-04-30T23:59:59Z",
  "eligibilityCriteria": "Bachelor's degree with minimum 3.0 GPA",
  "availableSeats": 50,
  "applicationFee": 100
}
```

### 2. Update Course - PUT /api/courses/:id

**Same as Create - All Fields Optional:**
```json
{
  // Can update any field
  "name": "Updated Name",
  "applicationStartDate": "2026-03-01T00:00:00Z",
  "applicationEndDate": "2026-05-31T23:59:59Z",
  "availableSeats": 45
}
```

### 3. Create Application - POST /api/applications

**No Changes Required:**
```json
{
  "student": "507f1f77bcf86cd799439013",
  "course": "507f1f77bcf86cd799439014"
}
```

**Note:** Backend automatically adds `appliedAt` and `intake` fields.

---

## 📥 Response Payloads (What You Receive)

### 1. Get Courses - GET /api/courses

**New Fields in Response:**
```json
{
  "success": true,
  "data": {
    "courses": [
      {
        "_id": "...",
        "name": "...",
        "university": {
          "_id": "...",
          "name": "...",
          "country": "...",
          // NEW FIELDS
          "address": {
            "street": "...",
            "city": "...",
            "state": "...",
            "postalCode": "...",
            "fullAddress": "..."
          },
          "website": "...",
          "establishedYear": 1885,
          "ranking": 3
        },
        "description": "...",
        "fees": 25000,
        "duration": "...",
        "level": "...",
        // NEW FIELDS
        "intake": {
          "_id": "...",
          "intakeName": "Fall 2026",
          "startDate": "2026-09-01T00:00:00.000Z",
          "status": "incoming"
        },
        "applicationStartDate": "2026-02-01T00:00:00.000Z",
        "applicationEndDate": "2026-04-30T23:59:59.000Z",
        "courseStatus": "open",
        "eligibilityCriteria": "...",
        "availableSeats": 50,
        "applicationFee": 100
      }
    ],
    "pagination": { ... }
  }
}
```

### 2. Get Applications - GET /api/applications

**New Fields in Response:**
```json
{
  "success": true,
  "data": {
    "applications": [
      {
        "_id": "...",
        "student": { ... },
        "course": {
          // Course includes all new fields
          "intake": { ... },
          "applicationStartDate": "...",
          "courseStatus": "open"
        },
        "agent": { ... },
        "status": "pending",
        // NEW FIELDS
        "appliedAt": "2026-02-15T10:30:00.000Z",
        "intake": {
          "_id": "...",
          "intakeName": "Fall 2026",
          "startDate": "2026-09-01T00:00:00.000Z"
        },
        "createdAt": "...",
        "updatedAt": "..."
      }
    ],
    "pagination": { ... }
  }
}
```

---

## 🔍 Query Parameters (URL Filters)

### Get Courses - GET /api/courses

**Before:**
```
GET /api/courses?university=xxx&level=Masters&page=1&limit=10
```

**After (Add These New Filters):**
```
GET /api/courses?university=xxx&level=Masters&intake=yyy&courseStatus=open&page=1&limit=10
```

**New Query Parameters:**
- `intake` - Filter by intake ID
- `courseStatus` - Filter by status (upcoming/open/closed/expired)

### NEW Endpoint: Get Available Courses

```
GET /api/courses/available?university=xxx&level=Masters&intake=yyy
```

Returns only courses with `courseStatus=open`

### NEW Endpoint: Get Courses by Intake

```
GET /api/courses/by-intake/:intakeId?courseStatus=open&level=Masters
```

Returns all courses for a specific intake

---

## ⚠️ Error Responses (New)

### Application Date Validation Errors

**Error 1: Too Early**
```json
{
  "success": false,
  "error": {
    "type": "ValidationError",
    "message": "Applications for this course haven't opened yet. Applications will open on February 1, 2026."
  }
}
```

**Error 2: Too Late**
```json
{
  "success": false,
  "error": {
    "type": "ValidationError",
    "message": "Applications for this course are closed. The application deadline was April 30, 2026."
  }
}
```

**Error 3: Wrong Status**
```json
{
  "success": false,
  "error": {
    "type": "ValidationError",
    "message": "This course is currently upcoming. Applications are only accepted for courses with 'open' status."
  }
}
```

### Course Creation Validation Errors

**Error: Invalid Dates**
```json
{
  "success": false,
  "error": {
    "type": "ValidationError",
    "message": "Application start date must be before end date"
  }
}
```

**Error: Date vs Intake Conflict**
```json
{
  "success": false,
  "error": {
    "type": "ValidationError",
    "message": "Application end date must be before or equal to intake start date"
  }
}
```

---

## 📋 TypeScript Interfaces (If Using TypeScript)

```typescript
// Course Interface
interface Course {
  _id: string;
  name: string;
  university: University;
  description: string;
  fees: number;
  duration?: string;
  level?: 'Bachelors' | 'Masters' | 'PhD';
  
  // NEW FIELDS
  intake?: Intake;
  applicationStartDate?: string; // ISO date string
  applicationEndDate?: string; // ISO date string
  courseStatus?: 'upcoming' | 'open' | 'closed' | 'expired';
  eligibilityCriteria?: string;
  availableSeats?: number;
  applicationFee?: number;
  
  createdAt: string;
  updatedAt: string;
}

// University Interface
interface University {
  _id: string;
  name: string;
  country: string;
  
  // NEW FIELDS
  address?: {
    street?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    fullAddress?: string;
  };
  website?: string;
  establishedYear?: number;
  ranking?: number;
  
  createdAt: string;
  updatedAt: string;
}

// Application Interface
interface Application {
  _id: string;
  student: User;
  course: Course;
  agent?: User;
  status: 'pending' | 'approved' | 'rejected' | 'in_progress';
  
  // NEW FIELDS
  appliedAt: string; // ISO date string
  intake?: Intake;
  
  createdAt: string;
  updatedAt: string;
}

// Intake Interface
interface Intake {
  _id: string;
  intakeName: string;
  startDate: string; // ISO date string
  expectedApplications: number;
  status: 'open' | 'close' | 'incoming' | 'in_progress';
  createdAt: string;
  updatedAt: string;
}

// Course Filters
interface CourseFilters {
  university?: string;
  level?: 'Bachelors' | 'Masters' | 'PhD';
  minFees?: number;
  maxFees?: number;
  search?: string;
  // NEW FILTERS
  intake?: string;
  courseStatus?: 'upcoming' | 'open' | 'closed' | 'expired';
  page?: number;
  limit?: number;
}

// Course Create/Update Payload
interface CoursePayload {
  name: string;
  university: string;
  description: string;
  fees: number;
  duration?: string;
  level?: 'Bachelors' | 'Masters' | 'PhD';
  // NEW FIELDS
  intake?: string;
  applicationStartDate?: string;
  applicationEndDate?: string;
  eligibilityCriteria?: string;
  availableSeats?: number;
  applicationFee?: number;
}
```

---

## 🎯 Quick Implementation Checklist

### For Course List/Display:
- [ ] Add `courseStatus` badge display
- [ ] Show `applicationStartDate` and `applicationEndDate`
- [ ] Display `intake` information
- [ ] Show `availableSeats` if present
- [ ] Show `applicationFee` if present
- [ ] Disable apply button if `courseStatus !== 'open'`

### For Course Filters:
- [ ] Add `courseStatus` dropdown filter
- [ ] Add `intake` dropdown filter
- [ ] Add "Show Available Only" quick filter button

### For Course Form (Admin):
- [ ] Add `intake` dropdown (fetch from /api/intakes)
- [ ] Add `applicationStartDate` datetime picker
- [ ] Add `applicationEndDate` datetime picker
- [ ] Add `eligibilityCriteria` textarea
- [ ] Add `availableSeats` number input
- [ ] Add `applicationFee` number input

### For Application Display:
- [ ] Show `appliedAt` timestamp
- [ ] Display `intake` information
- [ ] Show course `courseStatus`

### For Error Handling:
- [ ] Handle "haven't opened yet" error
- [ ] Handle "applications closed" error
- [ ] Handle "wrong status" error
- [ ] Display errors prominently with dates

### For API Calls:
- [ ] Update course fetch to include new filters
- [ ] Add call to `/api/courses/available`
- [ ] Add call to `/api/courses/by-intake/:id`
- [ ] Update course create payload
- [ ] Update course update payload

---

## 🚀 Priority Order

### High Priority (Must Have):
1. Display `courseStatus` badge
2. Show application dates
3. Disable apply button for non-open courses
4. Handle date validation errors

### Medium Priority (Should Have):
1. Add `courseStatus` filter
2. Add `intake` filter
3. Show intake information
4. Display eligibility criteria

### Low Priority (Nice to Have):
1. Show available seats
2. Show application fee
3. Show university address
4. Show university ranking

---

**Remember: All new fields are optional! Your existing code will continue to work without changes.**
