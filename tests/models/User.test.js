const fc = require('fast-check');
const mongoose = require('mongoose');
const User = require('../../src/models/User');
const Role = require('../../src/models/Role');
const Country = require('../../src/models/Country');

describe('User Model - Enhanced Profile Data Storage', () => {
  let studentRole, agentRole, testCountry;

  beforeEach(async () => {
    // Create test roles and country
    studentRole = await Role.create({ name: 'student' });
    agentRole = await Role.create({ name: 'agent' });
    testCountry = await Country.create({ 
      countryName: 'Test Country', 
      countryCode: 'TC' 
    });
  });

  // Property 2: Extended Profile Data Storage
  // Feature: enhanced-student-registration, Property 2: Extended Profile Data Storage
  test('Property 2: For any valid extended profile information provided during registration, the Registration_System should store all provided fields correctly in the user\'s profile', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate valid extended profile data
        fc.record({
          // Basic required fields
          firstName: fc.string({ minLength: 2, maxLength: 50 }).filter(s => s.trim().length >= 2),
          lastName: fc.string({ minLength: 2, maxLength: 50 }).filter(s => s.trim().length >= 2),
          email: fc.emailAddress(),
          password: fc.string({ minLength: 8, maxLength: 100 }),
          
          // Extended profile fields
          profile: fc.record({
            // Personal Information
            dateOfBirth: fc.date({ min: new Date('1950-01-01'), max: new Date('2010-12-31') }),
            phoneNumber: fc.string({ minLength: 10, maxLength: 20 }).filter(s => /^\+?[\d\s\-\(\)]+$/.test(s)),
            nationality: fc.string({ minLength: 2, maxLength: 50 }),
            address: fc.string({ minLength: 5, maxLength: 500 }),
            city: fc.string({ minLength: 2, maxLength: 100 }),
            postalCode: fc.string({ minLength: 3, maxLength: 20 }),
            
            // Academic Information
            highSchool: fc.string({ minLength: 2, maxLength: 200 }),
            graduationYear: fc.integer({ min: 2000, max: new Date().getFullYear() + 5 }),
            gpa: fc.float({ min: 0.0, max: 4.0, noNaN: true }),
            intendedMajor: fc.string({ minLength: 2, maxLength: 100 }),
            englishLevel: fc.constantFrom('Beginner', 'Intermediate', 'Advanced', 'Native'),
            lastInstitutionAttended: fc.string({ minLength: 2, maxLength: 200 })
          }, { requiredKeys: [] }) // All profile fields are optional
        }),
        
        async (userData) => {
          // Create user with extended profile data
          const user = await User.create({
            firstName: userData.firstName,
            lastName: userData.lastName,
            email: userData.email,
            password: userData.password,
            role: studentRole._id,
            profile: {
              ...userData.profile,
              country: testCountry._id // Add country reference
            }
          });

          // Retrieve the user from database
          const savedUser = await User.findById(user._id).populate('profile.country');

          // Verify all provided profile fields are stored correctly
          if (userData.profile.dateOfBirth) {
            expect(savedUser.profile.dateOfBirth).toEqual(userData.profile.dateOfBirth);
          }
          if (userData.profile.phoneNumber) {
            expect(savedUser.profile.phoneNumber).toBe(userData.profile.phoneNumber);
          }
          if (userData.profile.nationality) {
            expect(savedUser.profile.nationality).toBe(userData.profile.nationality);
          }
          if (userData.profile.address) {
            expect(savedUser.profile.address).toBe(userData.profile.address);
          }
          if (userData.profile.city) {
            expect(savedUser.profile.city).toBe(userData.profile.city);
          }
          if (userData.profile.postalCode) {
            expect(savedUser.profile.postalCode).toBe(userData.profile.postalCode);
          }
          if (userData.profile.highSchool) {
            expect(savedUser.profile.highSchool).toBe(userData.profile.highSchool);
          }
          if (userData.profile.graduationYear) {
            expect(savedUser.profile.graduationYear).toBe(userData.profile.graduationYear);
          }
          if (userData.profile.gpa) {
            expect(savedUser.profile.gpa).toBeCloseTo(userData.profile.gpa, 2);
          }
          if (userData.profile.intendedMajor) {
            expect(savedUser.profile.intendedMajor).toBe(userData.profile.intendedMajor);
          }
          if (userData.profile.englishLevel) {
            expect(savedUser.profile.englishLevel).toBe(userData.profile.englishLevel);
          }
          if (userData.profile.lastInstitutionAttended) {
            expect(savedUser.profile.lastInstitutionAttended).toBe(userData.profile.lastInstitutionAttended);
          }

          // Verify country reference is stored correctly
          expect(savedUser.profile.country.toString()).toBe(testCountry._id.toString());

          // Verify document status is initialized
          expect(savedUser.profile.documentStatus).toBeDefined();
          expect(savedUser.profile.documentStatus.passport.uploaded).toBe(false);
          expect(savedUser.profile.documentStatus.academicTranscript.uploaded).toBe(false);
          expect(savedUser.profile.documentStatus.englishCertificate.uploaded).toBe(false);
          expect(savedUser.profile.documentStatus.recommendationLetter.uploaded).toBe(false);
          expect(savedUser.profile.documentStatus.personalStatement.uploaded).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('User model helper methods work correctly', async () => {
    const user = await User.create({
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      password: 'password123',
      role: studentRole._id,
      profile: {
        dateOfBirth: new Date('1995-01-01'),
        phoneNumber: '+1234567890',
        nationality: 'American',
        country: testCountry._id,
        address: '123 Main St',
        city: 'New York',
        postalCode: '10001',
        highSchool: 'Test High School',
        graduationYear: 2020,
        gpa: 3.5,
        intendedMajor: 'Computer Science',
        englishLevel: 'Native',
        lastInstitutionAttended: 'Test University'
      }
    });

    // Test getDocumentStatus method
    const documentStatus = user.getDocumentStatus();
    expect(documentStatus.passport.uploaded).toBe(false);
    expect(documentStatus.academicTranscript.uploaded).toBe(false);

    // Test updateDocumentStatus method
    const mockDocumentId = new mongoose.Types.ObjectId();
    user.updateDocumentStatus('passport', mockDocumentId);
    
    expect(user.profile.documentStatus.passport.uploaded).toBe(true);
    expect(user.profile.documentStatus.passport.documentId).toEqual(mockDocumentId);
    expect(user.profile.documentStatus.passport.uploadedAt).toBeInstanceOf(Date);

    // Test getProfileCompleteness method
    const completeness = user.getProfileCompleteness();
    expect(completeness).toBeGreaterThan(90); // Should be high since most fields are filled
  });

  test('User model maintains backward compatibility', async () => {
    // Test creating user with minimal profile (old format)
    const user = await User.create({
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      password: 'password123',
      role: studentRole._id,
      profile: {
        dateOfBirth: new Date('1990-01-01'),
        address: '456 Oak St',
        phoneNumber: '+9876543210',
        companyName: 'Test Company' // Agent field
      }
    });

    const savedUser = await User.findById(user._id);
    
    // Verify old fields still work
    expect(savedUser.profile.dateOfBirth).toEqual(new Date('1990-01-01'));
    expect(savedUser.profile.address).toBe('456 Oak St');
    expect(savedUser.profile.phoneNumber).toBe('+9876543210');
    expect(savedUser.profile.companyName).toBe('Test Company');

    // Verify document status is initialized even for minimal profiles
    expect(savedUser.profile.documentStatus).toBeDefined();
    expect(savedUser.getDocumentStatus().passport.uploaded).toBe(false);
  });
});