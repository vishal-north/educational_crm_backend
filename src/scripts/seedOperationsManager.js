const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Role = require('../models/Role');

const seedOperationsAndManager = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Get role IDs
    const operationsRole = await Role.findOne({ name: 'operations' });
    const managerRole = await Role.findOne({ name: 'manager' });

    if (!operationsRole) {
      console.error('Operations role not found. Please run role seeding first.');
      process.exit(1);
    }

    if (!managerRole) {
      console.error('Manager role not found. Please run role seeding first.');
      process.exit(1);
    }

    console.log('Found roles:');
    console.log('- Operations Role ID:', operationsRole._id);
    console.log('- Manager Role ID:', managerRole._id);

    // Check if operations user already exists
    const existingOperations = await User.findOne({ email: 'operations@example.com' });
    if (existingOperations) {
      console.log('Operations user already exists:', existingOperations.email);
    } else {
      // Create operations user
      const hashedPasswordOps = await bcrypt.hash('operations123', 12);
      const operationsUser = await User.create({
        firstName: 'Operations',
        lastName: 'User',
        email: 'operations@example.com',
        password: hashedPasswordOps,
        role: operationsRole._id,
        isActive: true,
        isApproved: true
      });
      console.log('✓ Created operations user:', operationsUser.email);
      console.log('  - ID:', operationsUser._id);
      console.log('  - Password: operations123');
    }

    // Check if manager user already exists
    const existingManager = await User.findOne({ email: 'manager@example.com' });
    if (existingManager) {
      console.log('Manager user already exists:', existingManager.email);
    } else {
      // Create manager user
      const hashedPasswordMgr = await bcrypt.hash('manager123', 12);
      const managerUser = await User.create({
        firstName: 'Manager',
        lastName: 'User',
        email: 'manager@example.com',
        password: hashedPasswordMgr,
        role: managerRole._id,
        isActive: true,
        isApproved: true
      });
      console.log('✓ Created manager user:', managerUser.email);
      console.log('  - ID:', managerUser._id);
      console.log('  - Password: manager123');
    }

    console.log('\n=== Seeding Complete ===');
    console.log('\nYou can now login with:');
    console.log('Operations User:');
    console.log('  Email: operations@example.com');
    console.log('  Password: operations123');
    console.log('\nManager User:');
    console.log('  Email: manager@example.com');
    console.log('  Password: manager123');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding operations and manager users:', error);
    process.exit(1);
  }
};

// Run the seeding
seedOperationsAndManager();
