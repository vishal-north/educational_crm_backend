# Testing Guide - Course & Application Enhancement

## Prerequisites
- Server must be restarted to load new code
- You need admin credentials to create courses
- You need at least one intake created
- You need at least one university created

## Test Scenarios

### Scenario 1: Create Course with Application Dates

**Endpoint:** `POST /api/courses`

**Request:**
```json
{
  "name": "Master of Computer Science",
  "university": "<university_id>",
  "description": "Advanced computer science program with focus on AI and Machine Learning",
  "fees": 25000,
  "duration": "2 years",
  "level": "Masters",
  "intake": "<intake_id>",
  "applicationStartDate": "2026-02-01T00:00:00Z",
  "applicationEndDate": "2026-04-30T23:59:59Z",
  "eligibilityCriteria": "Bachelor's degree in Computer Science or related field with minimum 3.0 GPA",
  "availableSeats": 50,
  "applicationFee": 100
}
```

**Expected Response:**
- Status: 201
- Course created with `courseStatus` = 'upcoming' (if current date < start date)
- All fields populated including intake details

---

### Scenario 2: Try to Apply Before Course Opens

**Setup:** Create a course with future application dates

**Endpoint:** `POST /api/applications`

**Request:**
```json
{
  "student": "<student_id>",
  "course": "<course_id>"
}
```

**Expected Response:**
- Status: 400
- Error message: "Applications for this course haven't opened yet. Applications will open on February 1, 2026."

---

### Scenario 3: Try to Apply After Course Closes

**Setup:** Create a course with past application dates

**Endpoint:** `POST /api/applications`

**Request:**
```json
{
  "student": "<student_id>",
  "course": "<course_id>"
}
```

**Expected Response:**
- Status: 400
- Error message: "Applications for this course are closed. The application deadline was April 30, 2026."

---

### Scenario 4: Successfully Apply to Open Course

**Setup:** Create a course with current dates (start date in past, end date in future)

**Endpoint:** `POST /api/applications`

**Request:**
```json
{
  "student": "<student_id>",
  "course": "<course_id>"
}
```

**Expected Response:**
- Status: 201
- Application created successfully
- `appliedAt` field populated
- `intake` field populated from course

---

### Scenario 5: Get Available Courses

**Endpoint:** `GET /api/courses/available`

**Expected Response:**
- Status: 200
- Only courses with `courseStatus` = 'open'
- All courses have application dates within current date range

---

### Scenario 6: Get Courses by Intake

**Endpoint:** `GET /api/courses/by-intake/<intake_id>`

**Expected Response:**
- Status: 200
- All courses linked to the specified intake
- Can filter by `courseStatus` query parameter

---

### Scenario 7: Filter Courses by Status

**Endpoint:** `GET /api/courses?courseStatus=open`

**Expected Response:**
- Status: 200
- Only courses with status 'open'

---

### Scenario 8: Get Course Details

**Endpoint:** `GET /api/courses/<course_id>`

**Expected Response:**
- Status: 200
- Course with all new fields:
  - `intake` (populated)
  - `applicationStartDate`
  - `applicationEndDate`
  - `courseStatus`
  - `eligibilityCriteria`
  - `availableSeats`
  - `applicationFee`
- University with address details

---

### Scenario 9: Update Course Dates

**Endpoint:** `PUT /api/courses/<course_id>`

**Request:**
```json
{
  "applicationStartDate": "2026-03-01T00:00:00Z",
  "applicationEndDate": "2026-05-31T23:59:59Z"
}
```

**Expected Response:**
- Status: 200
- Course updated
- `courseStatus` recalculated based on new dates

---

### Scenario 10: Verify Cron Job

**Steps:**
1. Create a course with dates that will transition status soon
2. Wait for the next hour
3. Check server logs for: `[CRON] Course status update completed`
4. Verify course status was updated

**Expected Log Output:**
```
[CRON] Starting course status update job...
[CRON] Course <id> (<name>) status updated: upcoming -> open
[CRON] Course status update completed. Updated 1 out of 5 courses.
```

---

## Quick Test Script

```bash
# 1. Get admin token
TOKEN="<your_admin_token>"

# 2. Create a course with current dates (open)
curl -X POST http://localhost:5000/api/courses \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Course - Open",
    "university": "<university_id>",
    "description": "Test course for date validation",
    "fees": 10000,
    "intake": "<intake_id>",
    "applicationStartDate": "2026-01-01T00:00:00Z",
    "applicationEndDate": "2026-12-31T23:59:59Z"
  }'

# 3. Get available courses
curl -X GET "http://localhost:5000/api/courses/available" \
  -H "Authorization: Bearer $TOKEN"

# 4. Try to apply (should succeed if dates are current)
curl -X POST http://localhost:5000/api/applications \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "student": "<student_id>",
    "course": "<course_id_from_step_2>"
  }'

# 5. Create a course with future dates (upcoming)
curl -X POST http://localhost:5000/api/courses \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Course - Future",
    "university": "<university_id>",
    "description": "Test course for future dates",
    "fees": 10000,
    "intake": "<intake_id>",
    "applicationStartDate": "2027-01-01T00:00:00Z",
    "applicationEndDate": "2027-12-31T23:59:59Z"
  }'

# 6. Try to apply to future course (should fail)
curl -X POST http://localhost:5000/api/applications \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "student": "<student_id>",
    "course": "<course_id_from_step_5>"
  }'
```

---

## Validation Checklist

- [ ] Course creation with dates works
- [ ] Course status is calculated correctly
- [ ] Cannot apply before start date
- [ ] Cannot apply after end date
- [ ] Can apply during open period
- [ ] Available courses endpoint returns only open courses
- [ ] Courses by intake endpoint works
- [ ] Filter by courseStatus works
- [ ] Course details include all new fields
- [ ] Application includes intake and appliedAt
- [ ] Cron job runs and updates statuses
- [ ] Date validation error messages are clear
- [ ] Existing courses still work (backward compatibility)

---

## Common Issues & Solutions

### Issue: "Invalid intake ID"
**Solution:** Make sure the intake ID is a valid 24-character MongoDB ObjectId

### Issue: "Application start date must be before end date"
**Solution:** Check that applicationStartDate < applicationEndDate

### Issue: "Application end date must be before or equal to intake start date"
**Solution:** Ensure applicationEndDate <= intake.startDate

### Issue: Course status not updating
**Solution:** 
1. Check if cron job is running (look for logs)
2. Manually trigger: `require('./src/jobs/updateCourseStatus').updateCourseStatuses()`
3. Verify dates are set on the course

### Issue: Existing courses have no status
**Solution:** This is expected. Courses without dates default to 'upcoming'. Set dates to enable status management.

---

## Server Restart

**IMPORTANT:** You must restart the server for changes to take effect:

```bash
# Stop the server (Ctrl+C if running in terminal)
# Then start again:
npm start

# Or if using nodemon:
npm run dev
```

**Look for these logs on startup:**
```
Educational CRM API server running on port 5000
[CRON] Course status update job scheduled (runs every hour)
```

---

## Next Steps After Testing

1. ✅ Verify all test scenarios pass
2. ✅ Check server logs for any errors
3. ✅ Test with real data
4. ✅ Update frontend to use new fields
5. ⏳ Plan data migration for existing courses
6. ⏳ Make fields required after migration
