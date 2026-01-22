const cron = require('node-cron');
const Course = require('../models/Course');

// Update course statuses based on application dates
const updateCourseStatuses = async () => {
  try {
    console.log('[CRON] Starting course status update job...');
    
    const courses = await Course.find({
      $or: [
        { applicationStartDate: { $exists: true } },
        { applicationEndDate: { $exists: true } }
      ]
    }).populate('intake', 'startDate');
    
    let updatedCount = 0;
    
    for (const course of courses) {
      const oldStatus = course.courseStatus;
      await course.updateCourseStatus();
      
      if (oldStatus !== course.courseStatus) {
        await course.save();
        updatedCount++;
        console.log(`[CRON] Course ${course._id} (${course.name}) status updated: ${oldStatus} -> ${course.courseStatus}`);
      }
    }
    
    console.log(`[CRON] Course status update completed. Updated ${updatedCount} out of ${courses.length} courses.`);
  } catch (error) {
    console.error('[CRON] Error updating course statuses:', error);
  }
};

// Run every hour at minute 0
const startCourseStatusJob = () => {
  const job = cron.schedule('0 * * * *', updateCourseStatuses, {
    scheduled: true,
    timezone: "UTC"
  });
  
  console.log('[CRON] Course status update job scheduled (runs every hour)');
  
  return job;
};

// Export both the job starter and the update function (for manual triggers)
module.exports = {
  startCourseStatusJob,
  updateCourseStatuses
};
