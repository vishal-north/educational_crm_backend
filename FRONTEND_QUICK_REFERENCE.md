# Frontend Quick Reference Card

## 🚀 New Fields to Display

### Course Object - New Fields:
```javascript
course.intake                    // Object: { _id, intakeName, startDate, status }
course.applicationStartDate      // String: ISO date
course.applicationEndDate        // String: ISO date
course.courseStatus             // String: 'upcoming'|'open'|'closed'|'expired'
course.eligibilityCriteria      // String
course.availableSeats           // Number
course.applicationFee           // Number
course.university.address       // Object: { city, state, postalCode, ... }
course.university.website       // String
course.university.ranking       // Number
```

### Application Object - New Fields:
```javascript
application.appliedAt           // String: ISO date
application.intake              // Object: { _id, intakeName, startDate }
```

---

## 📡 New API Endpoints

```javascript
// Get only open courses
GET /api/courses/available

// Get courses by intake
GET /api/courses/by-intake/:intakeId

// Existing endpoints now support new filters:
GET /api/courses?intake=xxx&courseStatus=open
```

---

## 🎨 UI Components to Update

### 1. Course Card - Add:
```jsx
<StatusBadge status={course.courseStatus} />
<p>Apply: {course.applicationStartDate} - {course.applicationEndDate}</p>
<p>Intake: {course.intake?.intakeName}</p>
<button disabled={course.courseStatus !== 'open'}>Apply</button>
```

### 2. Course Filters - Add:
```jsx
<select name="courseStatus">
  <option value="">All Statuses</option>
  <option value="open">Open</option>
  <option value="upcoming">Upcoming</option>
  <option value="closed">Closed</option>
</select>

<select name="intake">
  <option value="">All Intakes</option>
  {/* Map intakes */}
</select>
```

### 3. Course Form (Admin) - Add:
```jsx
<select name="intake">{/* Intake options */}</select>
<input type="datetime-local" name="applicationStartDate" />
<input type="datetime-local" name="applicationEndDate" />
<textarea name="eligibilityCriteria" />
<input type="number" name="availableSeats" />
<input type="number" name="applicationFee" />
```

### 4. Application Card - Add:
```jsx
<p>Applied: {formatDate(application.appliedAt)}</p>
<p>Intake: {application.intake?.intakeName}</p>
```

---

## ⚠️ Error Handling

```javascript
// Handle these new error messages:
if (error.includes("haven't opened yet")) {
  // Show "Applications not open" message
}
if (error.includes("are closed")) {
  // Show "Applications closed" message
}
if (error.includes("currently")) {
  // Show course status message
}
```

---

## 🎨 Status Badge Component

```jsx
function StatusBadge({ status }) {
  const colors = {
    upcoming: 'blue',
    open: 'green',
    closed: 'orange',
    expired: 'red'
  };
  
  return (
    <span className={`badge badge-${colors[status]}`}>
      {status?.toUpperCase()}
    </span>
  );
}
```

---

## 📤 Request Payload Changes

### Create/Update Course:
```javascript
// Add these optional fields:
{
  // ... existing fields
  intake: "intakeId",
  applicationStartDate: "2026-02-01T00:00:00Z",
  applicationEndDate: "2026-04-30T23:59:59Z",
  eligibilityCriteria: "Bachelor's degree...",
  availableSeats: 50,
  applicationFee: 100
}
```

### Create Application:
```javascript
// No changes needed - same as before
{
  student: "studentId",
  course: "courseId"
}
```

---

## 🔍 Query Parameters

```javascript
// Add these to course queries:
?intake=xxx              // Filter by intake
&courseStatus=open       // Filter by status
```

---

## ✅ Priority Checklist

### Must Do (High Priority):
- [ ] Display `courseStatus` badge
- [ ] Show application dates
- [ ] Disable apply button if not open
- [ ] Handle date validation errors

### Should Do (Medium Priority):
- [ ] Add status filter
- [ ] Add intake filter
- [ ] Show intake info
- [ ] Display eligibility criteria

### Nice to Have (Low Priority):
- [ ] Show available seats
- [ ] Show application fee
- [ ] Show university address
- [ ] Add countdown timers

---

## 🎯 Testing Quick List

- [ ] Course list shows new fields
- [ ] Status badges display correctly
- [ ] Apply button disabled for non-open courses
- [ ] Error messages show for date violations
- [ ] Filters work with new parameters
- [ ] Forms include new fields
- [ ] Mobile view is responsive

---

## 💡 Pro Tips

1. **All fields are optional** - existing code won't break
2. **Check for null** - use optional chaining: `course.intake?.intakeName`
3. **Format dates** - convert ISO strings to readable format
4. **Status colors** - use consistent color scheme
5. **Error messages** - display prominently with dates
6. **Mobile first** - ensure responsive design

---

## 📞 Quick Help

**Issue:** Fields not showing
**Fix:** Check if backend is updated and server restarted

**Issue:** Apply button not disabling
**Fix:** Check `course.courseStatus === 'open'` condition

**Issue:** Dates not formatting
**Fix:** Use `new Date(isoString).toLocaleDateString()`

**Issue:** Filters not working
**Fix:** Verify query parameters are being sent

---

## 🔗 Full Documentation

- `FRONTEND_INTEGRATION_GUIDE.md` - Complete guide
- `FRONTEND_PAYLOAD_CHANGES.md` - Payload details
- `FRONTEND_CHANGES_SUMMARY.md` - Visual guide

---

**Start with displaying the new fields, then add interactions!**
