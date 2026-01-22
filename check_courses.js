const mongoose = require('mongoose');
require('dotenv').config();

const Course = require('./src/models/Course');
const University = require('./src/models/University');

async function checkCourses() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const courses = await Course.find();
    
    console.log(`\nTotal courses: ${courses.length}\n`);
    
    for (const course of courses) {
      const university = await University.findById(course.university);
      console.log(`Course: "${course.name}"`);
      console.log(`   University: ${university?.name || 'N/A'} (${course.university})`);
      console.log(`   ID: ${course._id}`);
      console.log(`   Description: ${course.description || 'N/A'}`);
      console.log(`   Fees: ${course.fees !== undefined ? course.fees : 'N/A'}`);
      console.log('');
    }

    await mongoose.connection.close();
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkCourses();
