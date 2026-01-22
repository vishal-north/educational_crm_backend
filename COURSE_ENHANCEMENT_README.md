# Course & Application Enhancement - Complete Implementation

## 🎯 Overview

This implementation adds comprehensive course management features including:
- Application date management (start/end dates)
- Automatic course status tracking (upcoming/open/closed/expired)
- Intake integration
- Application deadline validation
- Enhanced university information with location details
- Scheduled status updates via cron jobs

## 📦 What's Been Implemented

### ✅ Database Schema Changes
- **University Model**: Added address, website, establishedYear, ranking, countryRef
- **Course Model**: Added intake, application dates, status, eligibility, seats, fee
- **Application Model**: Added appliedAt timestamp and intake reference

### ✅ Business Logic
- Automatic course status calculation based on dates
- Application date validation (prevents early/late applications)
- Date logic validation (start < end, end <= intake start)
- Pre-save hooks for automatic status updates

### ✅ API Endpoints
- Enhanced existing course/application endpoints
- New: `GET /api/courses/available` - Get only open courses
- New: `GET /api/courses/by-intake/:intakeId` - Get courses by intake
- Added filters: `intake`, `courseStatus`

### ✅ Scheduled Jobs
- Hourly cron job to update course statuses
- Automatic status transitions
- Detailed logging

### ✅ Validation
- Updated course validators for new fields
- Date format validation
- Business rule validation

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Restart Server
```bash
npm start
# or for development
npm run dev
```

### 3. Verify Cron Job Started
Look for this log on startup:
```
[CRON] Course status update job scheduled (runs every hour)
```

## 📖 Usage Examples

### Create Course with Application Dates

```bash
POST /api/courses
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "name": "Master of Computer Science",
  "university": "507f1f77bcf86cd799439011",
  "description": "Advanced CS program",
  "fees": 25000,
  "duration": "2 years",
  "level": "Masters",
  "intake": "507f1f77bcf86cd799439012",
  "applicationStartDate": "2026-02-01T00:00:00Z",
  "applicationEndDate": "2026-04-30T23:59:59Z",
  "eligibilityCriteria": "Bachelor's degree with 3.0 GPA",
  "availableSeats": 50,
  "applicationFee": 100
}
```

### Get Available (Open) Courses

```bash
GET /api/courses/available
Authorization: Bearer <token>
```

### Get Courses by Intake

```bash
GET /api/courses/by-intake/507f1f77bcf86cd799439012
Authorization: Bearer <token>
```

### Filter Courses by Status

```bash
GET /api/courses?courseStatus=open
Authorization: Bearer <token>
```

### Apply to Course (with Date Validation)

```bash
POST /api/applications
Authorization: Bearer <token>
Content-Type: application/json

{
  "student": "507f1f77bcf86cd799439013",
  "course": "507f1f77bcf86cd799439014"
}
```

**Possible Responses:**
- ✅ Success (if course is open)
- ❌ "Applications haven't opened yet" (if too early)
- ❌ "Applications are closed" (if too late)
- ❌ "Course is currently {status}" (if not open)

## 📊 Course Status Flow

```
upcoming → open → closed → expired
    ↓        ↓       ↓        ↓
  Before   During  After    After
  start    period  end &    end &
  date              before   after
                    intake   intake
```

### Status Definitions:
- **upcoming**: Current date < applicationStartDate
- **open**: applicationStartDate ≤ Current date ≤ applicationEndDate
- **closed**: Current date > applicationEndDate AND intake hasn't started
- **expired**: Current date > applicationEndDate AND intake has started

## 🔄 Backward Compatibility

### ✅ No Breaking Changes
- All new fields are optional
- Existing courses continue to work
- Old API responses include all original fields
- New fields return `null` if not set

### Migration Path
1. **Phase 1** (Current): All fields optional, backward compatible
2. **Phase 2** (Future): Run migration scripts to populate data
3. **Phase 3** (Future): Make fields required

## 🛠️ Migration Scripts (For Future Use)

### When You're Ready to Migrate Existing Data:

```bash
# Migrate university countries to Country references
npm run migrate:countries

# Assign intakes and dates to existing courses
npm run migrate:courses

# Run all migrations
npm run migrate:all
```

**⚠️ Important:** Review and customize `src/scripts/migrateCoursesTemplate.js` before running!

## 📝 API Response Changes

### Course Response (Enhanced)
```json
{
  "_id": "...",
  "name": "Master of Computer Science",
  "university": {
    "_id": "...",
    "name": "Stanford University",
    "country": "USA",
    "address": {
      "city": "Stanford",
      "state": "California",
      "postalCode": "94305"
    }
  },
  "description": "...",
  "fees": 25000,
  "duration": "2 years",
  "level": "Masters",
  "intake": {
    "_id": "...",
    "intakeName": "Fall 2026",
    "startDate": "2026-09-01T00:00:00Z",
    "status": "incoming"
  },
  "applicationStartDate": "2026-02-01T00:00:00Z",
  "applicationEndDate": "2026-04-30T23:59:59Z",
  "courseStatus": "open",
  "eligibilityCriteria": "Bachelor's degree with 3.0 GPA",
  "availableSeats": 50,
  "applicationFee": 100,
  "createdAt": "...",
  "updatedAt": "..."
}
```

### Application Response (Enhanced)
```json
{
  "_id": "...",
  "student": { ... },
  "course": { ... },
  "agent": { ... },
  "status": "pending",
  "appliedAt": "2026-02-15T10:30:00Z",
  "intake": {
    "_id": "...",
    "intakeName": "Fall 2026",
    "startDate": "2026-09-01T00:00:00Z"
  },
  "createdAt": "...",
  "updatedAt": "..."
}
```

## 🧪 Testing

See `TESTING_GUIDE.md` for comprehensive testing scenarios.

### Quick Smoke Test:
```bash
# 1. Create a course with current dates
# 2. Verify courseStatus is calculated
# 3. Try to apply - should succeed
# 4. Check application has appliedAt and intake
# 5. Wait for next hour and check cron logs
```

## 📚 Documentation Files

- `COURSE_APPLICATION_ENHANCEMENT_PLAN.md` - Original detailed plan
- `IMPLEMENTATION_SUMMARY.md` - What was implemented
- `TESTING_GUIDE.md` - How to test the features
- `COURSE_ENHANCEMENT_README.md` - This file (quick reference)

## 🔍 Monitoring

### Cron Job Logs
The cron job runs every hour and logs:
```
[CRON] Starting course status update job...
[CRON] Course <id> (<name>) status updated: upcoming -> open
[CRON] Course status update completed. Updated X out of Y courses.
```

### Manual Status Update
If needed, you can manually trigger status updates:
```javascript
const { updateCourseStatuses } = require('./src/jobs/updateCourseStatus');
await updateCourseStatuses();
```

## ⚙️ Configuration

### Cron Schedule
Default: Every hour at minute 0 (`0 * * * *`)

To change, edit `src/jobs/updateCourseStatus.js`:
```javascript
const job = cron.schedule('0 * * * *', updateCourseStatuses, {
  scheduled: true,
  timezone: "UTC"
});
```

### Disable Cron Job
Set environment variable:
```bash
NODE_ENV=test
```

## 🐛 Troubleshooting

### Issue: Cron job not running
**Check:**
1. Server logs for `[CRON] Course status update job scheduled`
2. `NODE_ENV` is not set to 'test'
3. node-cron package is installed

### Issue: Course status not updating
**Check:**
1. Course has `applicationStartDate` and `applicationEndDate` set
2. Dates are valid Date objects
3. Cron job is running (check logs)

### Issue: Application validation failing
**Check:**
1. Course has application dates set
2. Current date is between start and end dates
3. Course status is 'open'

### Issue: "Invalid intake ID"
**Solution:** Ensure intake ID is a valid 24-character MongoDB ObjectId

## 📈 Performance Considerations

### Database Indexes
New indexes added automatically:
- `Course`: `{ intake: 1, courseStatus: 1 }`
- `Course`: `{ applicationStartDate: 1, applicationEndDate: 1 }`
- `Course`: `{ courseStatus: 1, applicationEndDate: 1 }`
- `Application`: `{ intake: 1 }`
- `Application`: `{ appliedAt: 1 }`
- `University`: `{ countryRef: 1 }`
- `University`: `{ 'address.city': 1, 'address.state': 1 }`

### Cron Job Impact
- Runs once per hour
- Only updates courses with dates set
- Minimal database load
- Can be optimized if needed

## 🔐 Security

### Authorization
- Course creation/update: Admin+ only
- Course viewing: All authenticated users
- Application creation: Students and Agents
- Date validation: Automatic, cannot be bypassed

### Validation
- All dates validated for format and logic
- Intake existence verified
- University existence verified
- Business rules enforced

## 🎓 Best Practices

### For Admins Creating Courses:
1. Always set intake when creating courses
2. Set realistic application date ranges
3. Ensure applicationEndDate ≤ intake.startDate
4. Set eligibility criteria for clarity
5. Track available seats if capacity matters

### For Students/Agents:
1. Check course status before applying
2. Use `/available` endpoint for open courses
3. Filter by intake to see relevant courses
4. Read error messages - they explain date issues

### For Developers:
1. Always populate intake when querying courses
2. Handle optional fields gracefully
3. Use courseStatus for filtering
4. Don't bypass date validation
5. Monitor cron job logs

## 📞 Support

### Common Questions:

**Q: Do I need to migrate existing courses?**
A: Not immediately. New fields are optional. Migrate when ready.

**Q: Will this break my frontend?**
A: No. All new fields are additions. Old fields unchanged.

**Q: Can I disable the cron job?**
A: Yes, set `NODE_ENV=test` or modify `src/app.js`

**Q: How do I change cron schedule?**
A: Edit `src/jobs/updateCourseStatus.js`

**Q: Can courses have no dates?**
A: Yes. They'll default to 'upcoming' status and accept applications.

## 🎉 Success Criteria

Your implementation is working correctly if:
- ✅ Server starts with cron job log
- ✅ Can create courses with dates
- ✅ Course status is calculated automatically
- ✅ Cannot apply before/after dates
- ✅ Can apply during open period
- ✅ Available courses endpoint works
- ✅ Cron job updates statuses hourly
- ✅ Existing courses still work

## 📅 Roadmap

### Completed ✅
- Schema updates
- Business logic
- API endpoints
- Validation
- Cron jobs
- Documentation

### Future Enhancements 🔮
- Seat availability tracking (decrement on approval)
- Email notifications for status changes
- Dashboard widgets for course statistics
- Bulk course operations
- Advanced reporting
- Make fields required (after migration)

---

## 🚀 You're All Set!

The implementation is complete and ready for use. Restart your server and start testing!

For detailed testing scenarios, see `TESTING_GUIDE.md`
For implementation details, see `IMPLEMENTATION_SUMMARY.md`
For the original plan, see `COURSE_APPLICATION_ENHANCEMENT_PLAN.md`

**Happy coding! 🎓**
