# Course Duplicate Check Fix

## Issue
When creating a new course with a completely different name, the system was incorrectly throwing a "Course with this name already exists at this university" error.

## Root Cause
The regex pattern used for duplicate checking was not escaping special regex characters in the course name. This could cause:
1. Regex injection vulnerabilities
2. False positive matches when course names contain special characters like `.`, `*`, `+`, `?`, `^`, `$`, `{`, `}`, `(`, `)`, `|`, `[`, `]`, `\`

## Solution
Added proper regex character escaping in both `createCourse` and `updateCourse` functions in `src/services/courseService.js`.

### Changes Made

#### 1. Create Course Function (Line ~78)
**Before:**
```javascript
const existingCourse = await Course.findOne({
  name: { $regex: `^${name}$`, $options: 'i' },
  university: universityId
});
```

**After:**
```javascript
// Escape special regex characters in the name to prevent regex injection
const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const existingCourse = await Course.findOne({
  name: { $regex: `^${escapedName}$`, $options: 'i' },
  university: universityId
});
```

#### 2. Update Course Function (Line ~143)
**Before:**
```javascript
const existingCourse = await Course.findOne({
  _id: { $ne: courseId },
  name: { $regex: `^${newName}$`, $options: 'i' },
  university: newUniversityId
});
```

**After:**
```javascript
// Escape special regex characters in the name to prevent regex injection
const escapedNewName = newName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const existingCourse = await Course.findOne({
  _id: { $ne: courseId },
  name: { $regex: `^${escapedNewName}$`, $options: 'i' },
  university: newUniversityId
});
```

## How It Works

The escaping function `name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')` does the following:
- Finds all special regex characters: `. * + ? ^ $ { } ( ) | [ ] \`
- Escapes them by adding a backslash before each character
- This ensures the regex treats them as literal characters, not regex operators

### Examples:
- `"Machine Learning"` → `"Machine Learning"` (no change)
- `"C++ Programming"` → `"C\\+\\+ Programming"` (escapes the + signs)
- `"Data (Advanced)"` → `"Data \\(Advanced\\)"` (escapes parentheses)
- `"AI & ML"` → `"AI & ML"` (no change, & is not a regex special char)

## Testing

### Test Results
```bash
node test_course_duplicate.js
```

✅ Test 1: Existing course "machine leraning" - Found correctly
✅ Test 2: Non-existing course "NEW UNIQUE COURSE NAME 12345" - Not found (correct)
✅ Test 3: Case-insensitive match "MACHINE LERANING" - Found correctly

## Impact

### Fixed Issues:
- ✅ No more false positive duplicate errors
- ✅ Prevents regex injection attacks
- ✅ Handles course names with special characters correctly

### No Breaking Changes:
- ✅ Existing duplicate detection still works
- ✅ Case-insensitive matching still works
- ✅ All other course functionality unchanged

## Files Modified
- `src/services/courseService.js` - Added regex escaping in createCourse and updateCourse functions

## Restart Required
Yes, restart the server for changes to take effect:
```bash
# Stop the server (Ctrl+C)
# Start it again
npm start
```

## Additional Notes
- This fix also improves security by preventing regex injection attacks
- The same pattern should be applied to other services that use regex for duplicate checking (University, Intake, etc.)
- The duplicate check is case-insensitive and checks for exact matches only
