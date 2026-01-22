# Course and Application Enhancement Plan

## Overview
This plan outlines the enhancement of the course and application system to include detailed location information, application deadlines, intake integration, and automatic course status management based on dates.

---

## Current System Analysis

### Existing Models:
1. **Country** - Has countryName, countryCode, numberOfUniversities, numberOfStudents
2. **University** - Has name, country (string, not reference)
3. **Course** - Has name, university (ref), description, fees, duration, level
4. **Intake** - Has intakeName, startDate, expectedApplications, status
5. **Application** - Has student, course, agent, status

### Current Issues:
- University stores country as string, not reference to Country model
- Course has no intake reference
- Course has no application deadline dates
- No location details (state, city, pincode) for universities
- No automatic course status based on application dates
- No validation preventing applications before/after deadlines

---

## Proposed Changes

### Phase 1: Model Schema Updates

#### 1.1 University Model Enhancement
**Add new fields:**
```javascript
{
  name: String (existing),
  country: ObjectId (CHANGE from String to ref 'Country'),
  
  // NEW FIELDS - Location Details
  address: {
    street: String,
    city: String (required),
    state: String (required),
    postalCode: String (required),
    fullAddress: String
  },
  
  // NEW FIELDS - Contact & Additional Info
  website: String,
  establishedYear: Number,
  ranking: Number,
  
  timestamps: true (existing)
}
```

**Migration Required:** Convert existing university.country strings to Country ObjectId references

#### 1.2 Course Model Enhancement
**Add new fields:**
```javascript
{
  name: String (existing),
  university: ObjectId (existing),
  description: String (existing),
  fees: Number (existing),
  duration: String (existing),
  level: String (existing),
  
  // NEW FIELDS - Intake Integration
  intake: {
    type: ObjectId,
    ref: 'Intake',
    required: true
  },
  
  // NEW FIELDS - Application Dates
  applicationStartDate: {
    type: Date,
    required: true
  },
  applicationEndDate: {
    type: Date,
    required: true
  },
  
  // NEW FIELDS - Course Status (auto-calculated)
  courseStatus: {
    type: String,
    enum: ['upcoming', 'open', 'closed', 'expired'],
    default: 'upcoming'
  },
  
  // NEW FIELDS - Additional Details
  eligibilityCriteria: String,
  availableSeats: Number,
  applicationFee: Number,
  
  timestamps: true (existing)
}
```

**Indexes to add:**
- `{ intake: 1, courseStatus: 1 }`
- `{ applicationStartDate: 1, applicationEndDate: 1 }`
- `{ courseStatus: 1, applicationEndDate: 1 }`

#### 1.3 Application Model Enhancement
**Add new fields:**
```javascript
{
  student: ObjectId (existing),
  course: ObjectId (existing),
  agent: ObjectId (existing),
  status: String (existing),
  
  // NEW FIELDS - Application Tracking
  appliedAt: {
    type: Date,
    default: Date.now
  },
  intake: {
    type: ObjectId,
    ref: 'Intake'
  },
  
  timestamps: true (existing)
}
```

---

### Phase 2: Business Logic Implementation

#### 2.1 Course Status Auto-Update Logic
**Implement a method to calculate and update course status:**

```javascript
// Status Rules:
// 'upcoming' - Current date < applicationStartDate
// 'open' - applicationStartDate <= Current date <= applicationEndDate
// 'closed' - Current date > applicationEndDate AND intake.startDate not passed
// 'expired' - Current date > applicationEndDate AND intake.startDate passed

courseSchema.methods.updateCourseStatus = function() {
  const now = new Date();
  const startDate = this.applicationStartDate;
  const endDate = this.applicationEndDate;
  
  if (now < startDate) {
    this.courseStatus = 'upcoming';
  } else if (now >= startDate && now <= endDate) {
    this.courseStatus = 'open';
  } else if (now > endDate) {
    // Check if intake has started
    if (this.intake && this.intake.startDate && now > this.intake.startDate) {
      this.courseStatus = 'expired';
    } else {
      this.courseStatus = 'closed';
    }
  }
  
  return this.courseStatus;
};
```

#### 2.2 Application Validation Logic
**Add validation before creating application:**

```javascript
// In applicationService.createApplication():

// 1. Fetch course with intake populated
const course = await Course.findById(courseId)
  .populate('intake', 'startDate')
  .populate('university', 'name country');

// 2. Check application dates
const now = new Date();

if (now < course.applicationStartDate) {
  throw createValidationError(
    `Applications for this course haven't opened yet. Applications open on ${course.applicationStartDate.toDateString()}`
  );
}

if (now > course.applicationEndDate) {
  throw createValidationError(
    `Applications for this course are closed. Application deadline was ${course.applicationEndDate.toDateString()}`
  );
}

// 3. Update course status before proceeding
course.updateCourseStatus();
await course.save();

// 4. Check if course is open
if (course.courseStatus !== 'open') {
  throw createValidationError(
    `This course is currently ${course.courseStatus}. Applications are only accepted for courses with 'open' status.`
  );
}

// 5. Set intake in application
applicationData.intake = course.intake;
```

#### 2.3 Scheduled Job for Course Status Updates
**Create a cron job to update course statuses:**

```javascript
// src/jobs/updateCourseStatus.js
const cron = require('node-cron');
const Course = require('../models/Course');

// Run every hour
const updateCourseStatusJob = cron.schedule('0 * * * *', async () => {
  try {
    const courses = await Course.find().populate('intake', 'startDate');
    
    for (const course of courses) {
      const oldStatus = course.courseStatus;
      course.updateCourseStatus();
      
      if (oldStatus !== course.courseStatus) {
        await course.save();
        console.log(`Course ${course._id} status updated: ${oldStatus} -> ${course.courseStatus}`);
      }
    }
  } catch (error) {
    console.error('Error updating course statuses:', error);
  }
});

module.exports = { updateCourseStatusJob };
```

---

### Phase 3: API Endpoint Updates

#### 3.1 Course Endpoints - New/Modified

**GET /api/courses**
- Add filters: `intake`, `courseStatus`, `country`
- Populate: `university` (with full address), `intake`
- Return courseStatus in response

**GET /api/courses/:id**
- Populate: `university` (with full address), `intake`
- Return full location details
- Return application date information
- Return current courseStatus

**POST /api/courses**
- Require: `intake`, `applicationStartDate`, `applicationEndDate`
- Validate: `applicationStartDate < applicationEndDate`
- Validate: `applicationEndDate <= intake.startDate`
- Auto-calculate initial `courseStatus`

**PUT /api/courses/:id**
- Allow updating dates and intake
- Re-validate date logic
- Recalculate `courseStatus` after update

**GET /api/courses/by-intake/:intakeId** (NEW)
- Get all courses for a specific intake
- Filter by courseStatus

**GET /api/courses/available** (NEW)
- Get only courses with status 'open'
- Useful for student/agent application views

#### 3.2 University Endpoints - Modified

**POST /api/universities**
- Require: `country` (ObjectId), `address.city`, `address.state`, `address.postalCode`
- Validate country exists

**PUT /api/universities/:id**
- Allow updating address and country reference

**GET /api/universities**
- Populate country details
- Add filter by country ObjectId

#### 3.3 Application Endpoints - Modified

**POST /api/applications**
- Add date validation (before/after deadline checks)
- Auto-populate intake from course
- Return detailed error messages for date violations

**GET /api/applications**
- Add filter by intake
- Populate intake details in response

---

### Phase 4: Data Migration

#### 4.1 University Country Migration
**Script: `src/scripts/migrateUniversityCountries.js`**

```javascript
// 1. Find all universities
// 2. For each university:
//    - Find matching Country by countryName
//    - If not found, create Country
//    - Update university.country to ObjectId
// 3. Update University schema
```

#### 4.2 Existing Courses Update
**Script: `src/scripts/updateExistingCourses.js`**

```javascript
// For existing courses without new fields:
// 1. Prompt admin to assign intake
// 2. Set default application dates
// 3. Calculate initial courseStatus
// OR mark them as 'draft' status until admin updates
```

---

### Phase 5: Validation Updates

#### 5.1 Course Validators
```javascript
// src/validators/courseValidators.js

createCourseSchema = {
  // existing fields...
  intake: ObjectId (required),
  applicationStartDate: Date (required),
  applicationEndDate: Date (required),
  address: {
    city: String (required),
    state: String (required),
    postalCode: String (required)
  }
}

// Add custom validation:
// - applicationStartDate < applicationEndDate
// - applicationEndDate <= intake.startDate
```

#### 5.2 University Validators
```javascript
// src/validators/universityValidators.js

createUniversitySchema = {
  name: String (required),
  country: ObjectId (required), // Changed from String
  address: {
    city: String (required),
    state: String (required),
    postalCode: String (required),
    street: String (optional),
    fullAddress: String (optional)
  },
  website: String (optional),
  establishedYear: Number (optional)
}
```

---

## Implementation Order

### Step 1: Database Schema Updates (No Breaking Changes Yet)
1. Add new fields to University model (keep country as String for now)
2. Add new fields to Course model (make new fields optional initially)
3. Add new fields to Application model
4. Deploy and test

### Step 2: Data Migration
1. Run university country migration script
2. Update University schema to use ObjectId for country
3. Update existing courses with default values or mark as draft
4. Deploy and test

### Step 3: Business Logic Implementation
1. Implement course status calculation method
2. Add application date validation in applicationService
3. Update course service to handle new fields
4. Deploy and test

### Step 4: API Updates
1. Update course endpoints with new filters and population
2. Update university endpoints
3. Update application endpoints with validation
4. Add new endpoints (by-intake, available)
5. Deploy and test

### Step 5: Scheduled Jobs
1. Implement course status update cron job
2. Test in staging
3. Deploy to production

### Step 6: Make Fields Required
1. After all data is migrated and validated
2. Update schemas to make new fields required
3. Update validators
4. Deploy

---

## Testing Checklist

### Unit Tests
- [ ] Course status calculation logic
- [ ] Application date validation
- [ ] University country reference validation

### Integration Tests
- [ ] Create course with intake and dates
- [ ] Apply to course before start date (should fail)
- [ ] Apply to course after end date (should fail)
- [ ] Apply to course during open period (should succeed)
- [ ] Course status auto-update

### Migration Tests
- [ ] University country migration (dry run)
- [ ] Existing courses update (dry run)
- [ ] Rollback procedures

---

## Rollback Plan

### If Issues Occur:
1. **Schema changes**: Keep old fields, add new fields as optional
2. **Migration issues**: Restore database from backup
3. **API issues**: Feature flag to disable new validation
4. **Performance issues**: Add database indexes, optimize queries

---

## Timeline Estimate

- **Phase 1** (Schema Updates): 2-3 hours
- **Phase 2** (Business Logic): 3-4 hours
- **Phase 3** (API Updates): 3-4 hours
- **Phase 4** (Data Migration): 2-3 hours
- **Phase 5** (Validation): 1-2 hours
- **Testing**: 3-4 hours
- **Total**: ~15-20 hours

---

## Breaking Changes Summary

### For Frontend:
1. University `country` field changes from String to Object with `_id`, `countryName`, `countryCode`
2. Course responses now include `intake`, `applicationStartDate`, `applicationEndDate`, `courseStatus`
3. Course creation requires `intake`, `applicationStartDate`, `applicationEndDate`
4. Application creation may fail with new date validation errors
5. University responses include `address` object with city, state, postalCode

### For Existing Data:
1. All universities need country migration
2. All existing courses need intake assignment and date setup
3. Database indexes will be added (may cause brief performance impact)

---

## Questions to Clarify Before Implementation

1. **Default Application Period**: For existing courses, what should be the default application period?
2. **Intake Assignment**: Should we create a default intake for existing courses, or require manual assignment?
3. **Course Status on Creation**: Should new courses default to 'upcoming' or should we calculate based on dates?
4. **Expired Courses**: Should expired courses be hidden from listings or just marked?
5. **Application Fee**: Is this per course or per application?
6. **Available Seats**: Should we track and decrement when applications are approved?
7. **University Address**: Are all fields (city, state, postalCode) mandatory?
8. **Backward Compatibility**: Do we need to support old API responses during transition?

---

## Notes

- All changes are designed to be backward compatible during migration
- Existing functionality will not break during phased rollout
- Database backups should be taken before each migration step
- Feature flags can be used to enable/disable new validation during testing
