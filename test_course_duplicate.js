const mongoose = require('mongoose');
require('dotenv').config();

const Course = require('./src/models/Course');

async function testDuplicateCheck() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Test 1: Check if "machine leraning" exists at nalanda university
    const universityId = '6964ad75b56cf07ca0fe4bba'; // nalanda university
    const testName = 'machine leraning';
    
    console.log(`\nTest 1: Checking for course "${testName}" at university ${universityId}`);
    const escapedName = testName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existing1 = await Course.findOne({
      name: { $regex: `^${escapedName}$`, $options: 'i' },
      university: universityId
    });
    console.log('Found:', existing1 ? `Yes - ${existing1.name}` : 'No');

    // Test 2: Check if "NEW UNIQUE COURSE NAME" exists
    const testName2 = 'NEW UNIQUE COURSE NAME 12345';
    console.log(`\nTest 2: Checking for course "${testName2}" at university ${universityId}`);
    const escapedName2 = testName2.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existing2 = await Course.findOne({
      name: { $regex: `^${escapedName2}$`, $options: 'i' },
      university: universityId
    });
    console.log('Found:', existing2 ? `Yes - ${existing2.name}` : 'No');

    // Test 3: Check case insensitive matching
    const testName3 = 'MACHINE LERANING';
    console.log(`\nTest 3: Checking for course "${testName3}" (uppercase) at university ${universityId}`);
    const escapedName3 = testName3.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existing3 = await Course.findOne({
      name: { $regex: `^${escapedName3}$`, $options: 'i' },
      university: universityId
    });
    console.log('Found:', existing3 ? `Yes - ${existing3.name}` : 'No');

    await mongoose.connection.close();
    console.log('\nTests completed');
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

testDuplicateCheck();
