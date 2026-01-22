#!/usr/bin/env node

require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/database');
const Country = require('../models/Country');
const Intake = require('../models/Intake');

const sampleCountries = [
  {
    countryName: 'United States',
    countryCode: 'US',
    numberOfUniversities: 150,
    numberOfStudents: 2500
  },
  {
    countryName: 'United Kingdom',
    countryCode: 'UK',
    numberOfUniversities: 85,
    numberOfStudents: 1200
  },
  {
    countryName: 'Canada',
    countryCode: 'CA',
    numberOfUniversities: 65,
    numberOfStudents: 800
  },
  {
    countryName: 'Australia',
    countryCode: 'AU',
    numberOfUniversities: 45,
    numberOfStudents: 600
  },
  {
    countryName: 'Germany',
    countryCode: 'DE',
    numberOfUniversities: 70,
    numberOfStudents: 900
  },
  {
    countryName: 'France',
    countryCode: 'FR',
    numberOfUniversities: 55,
    numberOfStudents: 700
  }
];

const sampleIntakes = [
  {
    intakeName: 'Fall 2024',
    startDate: new Date('2024-09-01'),
    expectedApplications: 500,
    status: 'in_progress'
  },
  {
    intakeName: 'Spring 2025',
    startDate: new Date('2025-01-15'),
    expectedApplications: 300,
    status: 'open'
  },
  {
    intakeName: 'Summer 2025',
    startDate: new Date('2025-06-01'),
    expectedApplications: 200,
    status: 'incoming'
  },
  {
    intakeName: 'Fall 2025',
    startDate: new Date('2025-09-01'),
    expectedApplications: 600,
    status: 'incoming'
  },
  {
    intakeName: 'Spring 2024',
    startDate: new Date('2024-01-15'),
    expectedApplications: 400,
    status: 'close'
  }
];

const seedCountriesAndIntakes = async () => {
  try {
    await connectDB();
    console.log('Connected to database');

    // Seed Countries
    console.log('Seeding countries...');
    for (const countryData of sampleCountries) {
      const existingCountry = await Country.findOne({
        $or: [
          { countryName: countryData.countryName },
          { countryCode: countryData.countryCode }
        ]
      });

      if (!existingCountry) {
        await Country.create(countryData);
        console.log(`Created country: ${countryData.countryName} (${countryData.countryCode})`);
      } else {
        console.log(`Country already exists: ${countryData.countryName}`);
      }
    }

    // Seed Intakes
    console.log('Seeding intakes...');
    for (const intakeData of sampleIntakes) {
      const existingIntake = await Intake.findOne({
        intakeName: intakeData.intakeName,
        startDate: intakeData.startDate
      });

      if (!existingIntake) {
        await Intake.create(intakeData);
        console.log(`Created intake: ${intakeData.intakeName} (${intakeData.startDate.toDateString()})`);
      } else {
        console.log(`Intake already exists: ${intakeData.intakeName}`);
      }
    }

    console.log('Countries and intakes seeded successfully!');
  } catch (error) {
    console.error('Error seeding countries and intakes:', error);
    process.exit(1);
  } finally {
    await disconnectDB();
    process.exit(0);
  }
};

seedCountriesAndIntakes();