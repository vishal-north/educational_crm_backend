/**
 * Migration Script Template for Existing Courses
 * 
 * This script is a TEMPLATE for future use when you're ready to:
 * 1. Assign intakes to existing courses
 * 2. Set default application dates
 * 3. Migrate university country strings to Country references
 * 
 * DO NOT RUN THIS YET - It's a template for when you're ready to migrate
 */

const mongoose = require('mongoose');
require('dotenv').config();

const Course = require('../models/Course');
const University = require('../models/University');
const Country = require('../models/Country');
const Intake = require('../models/Intake');

const migrateExistingCourses = async () => {
  try {
    console.log('Starting course migration...');
    
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Step 1: Find all courses without intake
    const coursesWithoutIntake = await Course.find({ intake: { $exists: false } });
    console.log(`Found ${coursesWithoutIntake.length} courses without intake`);

    // Step 2: Get a default intake (or create one)
    let defaultIntake = await Intake.findOne({ status: 'open' });
    
    if (!defaultIntake) {
      console.log('No open intake found. Creating default intake...');
      defaultIntake = await Intake.create({
        intakeName: 'Default Intake 2026',
        startDate: new Date('2026-09-01'),
        status: 'incoming',
        expectedApplications: 0
      });
      console.log('Default intake created:', defaultIntake._id);
    }

    // Step 3: Update courses with default values
    let updatedCount = 0;
    
    for (const course of coursesWithoutIntake) {
      // Set default application dates (6 months before intake start)
      const intakeStart = new Date(defaultIntake.startDate);
      const applicationStart = new Date(intakeStart);
      applicationStart.setMonth(applicationStart.getMonth() - 6);
      
      const applicationEnd = new Date(intakeStart);
      applicationEnd.setDate(applicationEnd.getDate() - 1); // Day before intake starts

      course.intake = defaultIntake._id;
      course.applicationStartDate = applicationStart;
      course.applicationEndDate = applicationEnd;
      
      // Calculate initial status
      await course.updateCourseStatus();
      
      await course.save();
      updatedCount++;
      
      console.log(`Updated course: ${course.name} (${course._id})`);
      console.log(`  - Intake: ${defaultIntake.intakeName}`);
      console.log(`  - Application dates: ${applicationStart.toDateString()} to ${applicationEnd.toDateString()}`);
      console.log(`  - Status: ${course.courseStatus}`);
    }

    console.log(`\nMigration completed! Updated ${updatedCount} courses.`);

  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

const migrateUniversityCountries = async () => {
  try {
    console.log('Starting university country migration...');
    
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find all universities with string country (not yet migrated)
    const universities = await University.find({ 
      country: { $type: 'string' },
      countryRef: { $exists: false }
    });
    
    console.log(`Found ${universities.length} universities to migrate`);

    let updatedCount = 0;
    let createdCountries = 0;

    for (const university of universities) {
      const countryName = university.country;
      
      // Find or create Country document
      let country = await Country.findOne({ 
        countryName: { $regex: new RegExp(`^${countryName}$`, 'i') }
      });

      if (!country) {
        // Create new country
        const countryCode = countryName.substring(0, 2).toUpperCase();
        country = await Country.create({
          countryName: countryName,
          countryCode: countryCode,
          numberOfUniversities: 0,
          numberOfStudents: 0
        });
        createdCountries++;
        console.log(`Created new country: ${countryName} (${country._id})`);
      }

      // Update university with country reference
      university.countryRef = country._id;
      await university.save();
      updatedCount++;

      console.log(`Updated university: ${university.name} -> ${countryName} (${country._id})`);
    }

    console.log(`\nMigration completed!`);
    console.log(`- Updated ${updatedCount} universities`);
    console.log(`- Created ${createdCountries} new countries`);

  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

// Main execution
const runMigration = async () => {
  const args = process.argv.slice(2);
  const command = args[0];

  switch (command) {
    case 'courses':
      await migrateExistingCourses();
      break;
    case 'countries':
      await migrateUniversityCountries();
      break;
    case 'all':
      await migrateUniversityCountries();
      await migrateExistingCourses();
      break;
    default:
      console.log('Usage:');
      console.log('  npm run migrate:courses    - Migrate courses (add intake and dates)');
      console.log('  npm run migrate:countries  - Migrate university countries to references');
      console.log('  npm run migrate:all        - Run all migrations');
      console.log('\nNote: This is a template. Review and customize before running!');
  }
};

// Only run if called directly
if (require.main === module) {
  runMigration();
}

module.exports = {
  migrateExistingCourses,
  migrateUniversityCountries
};
