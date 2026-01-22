# Frontend Integration Guide - Course Enhancement

## 📋 Overview

This guide explains what changes you need to make in your frontend to integrate the new course and application features.

---

## 🔄 API Response Changes

### 1. Course Response (Enhanced)

**Before:**
```json
{
  "_id": "...",
  "name": "Master of Computer Science",
  "university": {
    "_id": "...",
    "name": "Stanford University",
    "country": "USA"
  },
  "description": "...",
  "fees": 25000,
  "duration": "2 years",
  "level": "Masters"
}
```

**After (New Fields Added):**
```json
{
  "_id": "...",
  "name": "Master of Computer Science",
  "university": {
    "_id": "...",
    "name": "Stanford University",
    "country": "USA",
    "address": {
      "street": "450 Serra Mall",
      "city": "Stanford",
      "state": "California",
      "postalCode": "94305",
      "fullAddress": "450 Serra Mall, Stanford, CA 94305"
    },
    "website": "https://www.stanford.edu",
    "establishedYear": 1885,
    "ranking": 3
  },
  "description": "...",
  "fees": 25000,
  "duration": "2 years",
  "level": "Masters",
  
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
  "eligibilityCriteria": "Bachelor's degree in CS with minimum 3.0 GPA",
  "availableSeats": 50,
  "applicationFee": 100,
  
  "createdAt": "...",
  "updatedAt": "..."
}
```

### 2. Application Response (Enhanced)

**Before:**
```json
{
  "_id": "...",
  "student": { ... },
  "course": { ... },
  "agent": { ... },
  "status": "pending",
  "createdAt": "...",
  "updatedAt": "..."
}
```

**After (New Fields Added):**
```json
{
  "_id": "...",
  "student": { ... },
  "course": { 
    // Course now includes all new fields
    "intake": { ... },
    "applicationStartDate": "...",
    "applicationEndDate": "...",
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
```

---

## 🎨 UI Changes Needed

### 1. Course List/Card Component

**Add These Fields to Display:**

```jsx
// Course Card Component
function CourseCard({ course }) {
  return (
    <div className="course-card">
      <h3>{course.name}</h3>
      <p>{course.university.name}</p>
      
      {/* NEW: Show course status badge */}
      <StatusBadge status={course.courseStatus} />
      
      {/* NEW: Show application dates */}
      {course.applicationStartDate && course.applicationEndDate && (
        <div className="application-dates">
          <p>Applications: {formatDate(course.applicationStartDate)} - {formatDate(course.applicationEndDate)}</p>
        </div>
      )}
      
      {/* NEW: Show intake information */}
      {course.intake && (
        <div className="intake-info">
          <p>Intake: {course.intake.intakeName}</p>
          <p>Starts: {formatDate(course.intake.startDate)}</p>
        </div>
      )}
      
      {/* NEW: Show available seats */}
      {course.availableSeats && (
        <p>Available Seats: {course.availableSeats}</p>
      )}
      
      {/* NEW: Show application fee */}
      {course.applicationFee && (
        <p>Application Fee: ${course.applicationFee}</p>
      )}
      
      <p>Fees: ${course.fees}</p>
      <p>Duration: {course.duration}</p>
      
      {/* NEW: Disable apply button based on status */}
      <button 
        disabled={course.courseStatus !== 'open'}
        onClick={() => handleApply(course._id)}
      >
        {getApplyButtonText(course.courseStatus)}
      </button>
    </div>
  );
}

// Helper function for button text
function getApplyButtonText(status) {
  switch(status) {
    case 'upcoming': return 'Applications Not Open Yet';
    case 'open': return 'Apply Now';
    case 'closed': return 'Applications Closed';
    case 'expired': return 'Course Expired';
    default: return 'Apply';
  }
}

// Status badge component
function StatusBadge({ status }) {
  const colors = {
    upcoming: 'blue',
    open: 'green',
    closed: 'orange',
    expired: 'red'
  };
  
  return (
    <span className={`badge badge-${colors[status]}`}>
      {status.toUpperCase()}
    </span>
  );
}
```

### 2. Course Details Page

**Add These Sections:**

```jsx
function CourseDetails({ course }) {
  return (
    <div className="course-details">
      {/* Existing fields */}
      <h1>{course.name}</h1>
      <p>{course.description}</p>
      
      {/* NEW: Application Timeline Section */}
      <section className="application-timeline">
        <h2>Application Timeline</h2>
        <StatusBadge status={course.courseStatus} />
        
        {course.applicationStartDate && (
          <div>
            <strong>Applications Open:</strong> {formatDate(course.applicationStartDate)}
          </div>
        )}
        
        {course.applicationEndDate && (
          <div>
            <strong>Applications Close:</strong> {formatDate(course.applicationEndDate)}
          </div>
        )}
        
        {course.intake && (
          <div>
            <strong>Course Starts:</strong> {formatDate(course.intake.startDate)}
          </div>
        )}
      </section>
      
      {/* NEW: Eligibility Section */}
      {course.eligibilityCriteria && (
        <section className="eligibility">
          <h2>Eligibility Criteria</h2>
          <p>{course.eligibilityCriteria}</p>
        </section>
      )}
      
      {/* NEW: Intake Information */}
      {course.intake && (
        <section className="intake-info">
          <h2>Intake Information</h2>
          <p><strong>Intake:</strong> {course.intake.intakeName}</p>
          <p><strong>Start Date:</strong> {formatDate(course.intake.startDate)}</p>
          <p><strong>Status:</strong> {course.intake.status}</p>
        </section>
      )}
      
      {/* NEW: University Details with Address */}
      <section className="university-info">
        <h2>University Information</h2>
        <p><strong>Name:</strong> {course.university.name}</p>
        <p><strong>Country:</strong> {course.university.country}</p>
        
        {course.university.address && (
          <div>
            <strong>Address:</strong>
            <p>{course.university.address.fullAddress || 
               `${course.university.address.city}, ${course.university.address.state} ${course.university.address.postalCode}`}
            </p>
          </div>
        )}
        
        {course.university.website && (
          <p><strong>Website:</strong> <a href={course.university.website} target="_blank">{course.university.website}</a></p>
        )}
        
        {course.university.ranking && (
          <p><strong>Ranking:</strong> #{course.university.ranking}</p>
        )}
      </section>
      
      {/* NEW: Seats and Fee Information */}
      <section className="course-info">
        <h2>Course Information</h2>
        <p><strong>Tuition Fees:</strong> ${course.fees}</p>
        {course.applicationFee && (
          <p><strong>Application Fee:</strong> ${course.applicationFee}</p>
        )}
        {course.availableSeats && (
          <p><strong>Available Seats:</strong> {course.availableSeats}</p>
        )}
        <p><strong>Duration:</strong> {course.duration}</p>
        <p><strong>Level:</strong> {course.level}</p>
      </section>
    </div>
  );
}
```

### 3. Course Filters Component

**Add New Filter Options:**

```jsx
function CourseFilters({ filters, setFilters }) {
  const [intakes, setIntakes] = useState([]);
  
  // Fetch intakes for filter
  useEffect(() => {
    fetchIntakes().then(setIntakes);
  }, []);
  
  return (
    <div className="course-filters">
      {/* Existing filters */}
      <select 
        value={filters.university} 
        onChange={(e) => setFilters({...filters, university: e.target.value})}
      >
        <option value="">All Universities</option>
        {/* ... */}
      </select>
      
      <select 
        value={filters.level} 
        onChange={(e) => setFilters({...filters, level: e.target.value})}
      >
        <option value="">All Levels</option>
        <option value="Bachelors">Bachelors</option>
        <option value="Masters">Masters</option>
        <option value="PhD">PhD</option>
      </select>
      
      {/* NEW: Course Status Filter */}
      <select 
        value={filters.courseStatus} 
        onChange={(e) => setFilters({...filters, courseStatus: e.target.value})}
      >
        <option value="">All Statuses</option>
        <option value="upcoming">Upcoming</option>
        <option value="open">Open</option>
        <option value="closed">Closed</option>
        <option value="expired">Expired</option>
      </select>
      
      {/* NEW: Intake Filter */}
      <select 
        value={filters.intake} 
        onChange={(e) => setFilters({...filters, intake: e.target.value})}
      >
        <option value="">All Intakes</option>
        {intakes.map(intake => (
          <option key={intake._id} value={intake._id}>
            {intake.intakeName}
          </option>
        ))}
      </select>
      
      {/* NEW: Quick filter for available courses */}
      <button 
        onClick={() => setFilters({...filters, courseStatus: 'open'})}
        className="btn-filter-available"
      >
        Show Only Available Courses
      </button>
    </div>
  );
}
```

### 4. Application Form Component

**Handle New Error Messages:**

```jsx
function ApplicationForm({ courseId, studentId }) {
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          student: studentId,
          course: courseId
        })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        // NEW: Handle date validation errors
        if (data.error?.message) {
          setError(data.error.message);
        } else {
          setError('Failed to submit application');
        }
        return;
      }
      
      // Success
      onSuccess(data.data);
      
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <form onSubmit={handleSubmit}>
      {/* NEW: Show error messages prominently */}
      {error && (
        <div className="alert alert-error">
          <strong>Cannot Apply:</strong> {error}
        </div>
      )}
      
      <button type="submit" disabled={loading}>
        {loading ? 'Submitting...' : 'Submit Application'}
      </button>
    </form>
  );
}
```

### 5. Application List Component

**Display New Fields:**

```jsx
function ApplicationCard({ application }) {
  return (
    <div className="application-card">
      <h3>{application.course.name}</h3>
      <p>University: {application.course.university.name}</p>
      <p>Status: <StatusBadge status={application.status} /></p>
      
      {/* NEW: Show when applied */}
      <p>Applied: {formatDate(application.appliedAt)}</p>
      
      {/* NEW: Show intake information */}
      {application.intake && (
        <p>Intake: {application.intake.intakeName} (Starts: {formatDate(application.intake.startDate)})</p>
      )}
      
      {/* NEW: Show course status */}
      {application.course.courseStatus && (
        <p>Course Status: <StatusBadge status={application.course.courseStatus} /></p>
      )}
      
      <button onClick={() => viewDetails(application._id)}>
        View Details
      </button>
    </div>
  );
}
```

---

## 📡 API Calls to Update

### 1. Fetch Courses (Add New Filters)

**Before:**
```javascript
const fetchCourses = async (filters) => {
  const params = new URLSearchParams({
    university: filters.university || '',
    level: filters.level || '',
    page: filters.page || 1,
    limit: filters.limit || 10
  });
  
  const response = await fetch(`/api/courses?${params}`);
  return response.json();
};
```

**After (Add New Filters):**
```javascript
const fetchCourses = async (filters) => {
  const params = new URLSearchParams({
    university: filters.university || '',
    level: filters.level || '',
    // NEW FILTERS
    intake: filters.intake || '',
    courseStatus: filters.courseStatus || '',
    page: filters.page || 1,
    limit: filters.limit || 10
  });
  
  const response = await fetch(`/api/courses?${params}`);
  return response.json();
};
```

### 2. NEW: Fetch Available Courses Only

```javascript
const fetchAvailableCourses = async (filters = {}) => {
  const params = new URLSearchParams({
    university: filters.university || '',
    level: filters.level || '',
    intake: filters.intake || '',
    page: filters.page || 1,
    limit: filters.limit || 10
  });
  
  const response = await fetch(`/api/courses/available?${params}`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  return response.json();
};
```

### 3. NEW: Fetch Courses by Intake

```javascript
const fetchCoursesByIntake = async (intakeId, filters = {}) => {
  const params = new URLSearchParams({
    courseStatus: filters.courseStatus || '',
    level: filters.level || '',
    page: filters.page || 1,
    limit: filters.limit || 10
  });
  
  const response = await fetch(`/api/courses/by-intake/${intakeId}?${params}`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  return response.json();
};
```

### 4. Create Course (Add New Fields)

**Before:**
```javascript
const createCourse = async (courseData) => {
  const response = await fetch('/api/courses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      name: courseData.name,
      university: courseData.university,
      description: courseData.description,
      fees: courseData.fees,
      duration: courseData.duration,
      level: courseData.level
    })
  });
  
  return response.json();
};
```

**After (Add New Fields):**
```javascript
const createCourse = async (courseData) => {
  const response = await fetch('/api/courses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      name: courseData.name,
      university: courseData.university,
      description: courseData.description,
      fees: courseData.fees,
      duration: courseData.duration,
      level: courseData.level,
      
      // NEW FIELDS (all optional)
      intake: courseData.intake || undefined,
      applicationStartDate: courseData.applicationStartDate || undefined,
      applicationEndDate: courseData.applicationEndDate || undefined,
      eligibilityCriteria: courseData.eligibilityCriteria || undefined,
      availableSeats: courseData.availableSeats || undefined,
      applicationFee: courseData.applicationFee || undefined
    })
  });
  
  return response.json();
};
```

### 5. Update Course (Add New Fields)

```javascript
const updateCourse = async (courseId, updates) => {
  const response = await fetch(`/api/courses/${courseId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      // Existing fields
      name: updates.name,
      description: updates.description,
      fees: updates.fees,
      duration: updates.duration,
      level: updates.level,
      
      // NEW FIELDS (all optional)
      intake: updates.intake,
      applicationStartDate: updates.applicationStartDate,
      applicationEndDate: updates.applicationEndDate,
      eligibilityCriteria: updates.eligibilityCriteria,
      availableSeats: updates.availableSeats,
      applicationFee: updates.applicationFee
    })
  });
  
  return response.json();
};
```

---

## 📝 Form Changes

### 1. Course Creation/Edit Form (Admin)

**Add These Fields:**

```jsx
function CourseForm({ course, onSubmit }) {
  const [formData, setFormData] = useState({
    name: course?.name || '',
    university: course?.university?._id || '',
    description: course?.description || '',
    fees: course?.fees || '',
    duration: course?.duration || '',
    level: course?.level || '',
    
    // NEW FIELDS
    intake: course?.intake?._id || '',
    applicationStartDate: course?.applicationStartDate || '',
    applicationEndDate: course?.applicationEndDate || '',
    eligibilityCriteria: course?.eligibilityCriteria || '',
    availableSeats: course?.availableSeats || '',
    applicationFee: course?.applicationFee || ''
  });
  
  const [intakes, setIntakes] = useState([]);
  
  useEffect(() => {
    // Fetch intakes for dropdown
    fetchIntakes().then(setIntakes);
  }, []);
  
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(formData); }}>
      {/* Existing fields */}
      <input 
        type="text" 
        placeholder="Course Name"
        value={formData.name}
        onChange={(e) => setFormData({...formData, name: e.target.value})}
        required
      />
      
      {/* ... other existing fields ... */}
      
      {/* NEW: Intake Selection */}
      <div className="form-group">
        <label>Intake</label>
        <select 
          value={formData.intake}
          onChange={(e) => setFormData({...formData, intake: e.target.value})}
        >
          <option value="">Select Intake (Optional)</option>
          {intakes.map(intake => (
            <option key={intake._id} value={intake._id}>
              {intake.intakeName} - Starts {formatDate(intake.startDate)}
            </option>
          ))}
        </select>
      </div>
      
      {/* NEW: Application Dates */}
      <div className="form-group">
        <label>Application Start Date</label>
        <input 
          type="datetime-local"
          value={formData.applicationStartDate ? new Date(formData.applicationStartDate).toISOString().slice(0, 16) : ''}
          onChange={(e) => setFormData({...formData, applicationStartDate: e.target.value ? new Date(e.target.value).toISOString() : ''})}
        />
      </div>
      
      <div className="form-group">
        <label>Application End Date</label>
        <input 
          type="datetime-local"
          value={formData.applicationEndDate ? new Date(formData.applicationEndDate).toISOString().slice(0, 16) : ''}
          onChange={(e) => setFormData({...formData, applicationEndDate: e.target.value ? new Date(e.target.value).toISOString() : ''})}
        />
      </div>
      
      {/* NEW: Eligibility Criteria */}
      <div className="form-group">
        <label>Eligibility Criteria</label>
        <textarea 
          placeholder="e.g., Bachelor's degree with minimum 3.0 GPA"
          value={formData.eligibilityCriteria}
          onChange={(e) => setFormData({...formData, eligibilityCriteria: e.target.value})}
          rows="3"
        />
      </div>
      
      {/* NEW: Available Seats */}
      <div className="form-group">
        <label>Available Seats</label>
        <input 
          type="number"
          min="0"
          placeholder="e.g., 50"
          value={formData.availableSeats}
          onChange={(e) => setFormData({...formData, availableSeats: e.target.value})}
        />
      </div>
      
      {/* NEW: Application Fee */}
      <div className="form-group">
        <label>Application Fee ($)</label>
        <input 
          type="number"
          min="0"
          step="0.01"
          placeholder="e.g., 100"
          value={formData.applicationFee}
          onChange={(e) => setFormData({...formData, applicationFee: e.target.value})}
        />
      </div>
      
      <button type="submit">
        {course ? 'Update Course' : 'Create Course'}
      </button>
    </form>
  );
}
```

---

## 🎨 CSS/Styling Suggestions

```css
/* Status badges */
.badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
}

.badge-blue {
  background-color: #3b82f6;
  color: white;
}

.badge-green {
  background-color: #10b981;
  color: white;
}

.badge-orange {
  background-color: #f59e0b;
  color: white;
}

.badge-red {
  background-color: #ef4444;
  color: white;
}

/* Application timeline */
.application-timeline {
  background: #f3f4f6;
  padding: 16px;
  border-radius: 8px;
  margin: 16px 0;
}

.application-timeline > div {
  margin: 8px 0;
}

/* Disabled apply button */
button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Error alerts */
.alert-error {
  background-color: #fee2e2;
  border: 1px solid #ef4444;
  color: #991b1b;
  padding: 12px;
  border-radius: 6px;
  margin: 16px 0;
}
```

---

## 🔔 Error Handling

### Handle New Error Messages

```javascript
// Error messages you might receive
const errorMessages = {
  // Date validation errors
  'Applications for this course haven\'t opened yet': 'Show countdown to start date',
  'Applications for this course are closed': 'Show "Applications Closed" message',
  'This course is currently': 'Parse status and show appropriate message',
  
  // Validation errors
  'Application start date must be before end date': 'Fix form validation',
  'Application end date must be before or equal to intake start date': 'Fix form validation',
  'Invalid intake ID': 'Check intake selection',
  'Intake not found': 'Refresh intake list'
};

// Error handler
function handleApplicationError(error) {
  if (error.message.includes('haven\'t opened yet')) {
    // Extract date and show countdown
    const match = error.message.match(/on (.+)\./);
    if (match) {
      const openDate = new Date(match[1]);
      return {
        type: 'upcoming',
        message: `Applications will open on ${formatDate(openDate)}`,
        countdown: getCountdown(openDate)
      };
    }
  }
  
  if (error.message.includes('are closed')) {
    return {
      type: 'closed',
      message: 'Applications for this course are closed',
      action: 'Browse other courses'
    };
  }
  
  if (error.message.includes('currently')) {
    const status = error.message.match(/currently (\w+)/)?.[1];
    return {
      type: 'status',
      status: status,
      message: error.message
    };
  }
  
  return {
    type: 'error',
    message: error.message
  };
}
```

---

## 📱 Mobile Responsive Considerations

```jsx
// Show condensed info on mobile
function CourseCardMobile({ course }) {
  return (
    <div className="course-card-mobile">
      <div className="course-header">
        <h3>{course.name}</h3>
        <StatusBadge status={course.courseStatus} />
      </div>
      
      <div className="course-meta">
        <span>{course.university.name}</span>
        {course.intake && <span> • {course.intake.intakeName}</span>}
      </div>
      
      {course.applicationEndDate && (
        <div className="deadline">
          Apply by: {formatDate(course.applicationEndDate)}
        </div>
      )}
      
      <div className="course-footer">
        <span>${course.fees}</span>
        <button disabled={course.courseStatus !== 'open'}>
          {course.courseStatus === 'open' ? 'Apply' : 'Not Available'}
        </button>
      </div>
    </div>
  );
}
```

---

## ✅ Testing Checklist

### Frontend Testing:
- [ ] Course list displays new fields correctly
- [ ] Status badges show correct colors
- [ ] Application dates are formatted properly
- [ ] Intake information displays correctly
- [ ] Filters work with new parameters
- [ ] "Available Courses" endpoint works
- [ ] "Courses by Intake" endpoint works
- [ ] Apply button is disabled for non-open courses
- [ ] Error messages display correctly
- [ ] Course creation form includes new fields
- [ ] Course edit form includes new fields
- [ ] Application list shows new fields
- [ ] Mobile view is responsive
- [ ] Date pickers work correctly
- [ ] Validation errors are handled

---

## 🚀 Deployment Steps

1. **Update API base URL** (if needed)
2. **Test in development** with backend running
3. **Update TypeScript types** (if using TypeScript)
4. **Test all forms** with new fields
5. **Test error handling** for date validation
6. **Test filters** with new parameters
7. **Deploy to staging**
8. **User acceptance testing**
9. **Deploy to production**

---

## 📞 Support

If you encounter issues:
1. Check browser console for errors
2. Verify API responses match expected format
3. Check network tab for failed requests
4. Ensure backend is running latest version
5. Verify authentication tokens are valid

---

**All changes are backward compatible - existing functionality will continue to work!**
