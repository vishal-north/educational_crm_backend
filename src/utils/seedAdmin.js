require('dotenv').config();
const { connectDB } = require('../config/database');
const { hashPassword } = require('./password');
const Role = require('../models/Role');
const User = require('../models/User');

const seedRoles = async () => {
  try {
    console.log('Seeding roles...');
    
    const roles = ['student', 'agent', 'operations', 'manager', 'admin', 'superadmin'];
    
    for (const roleName of roles) {
      const existingRole = await Role.findOne({ name: roleName });
      if (!existingRole) {
        await Role.create({ name: roleName });
        console.log(`Created role: ${roleName}`);
      }
    }
    
    console.log('Roles seeding completed');
  } catch (error) {
    console.error('Error seeding roles:', error.message);
    throw error;
  }
};

const seedAdminUsers = async () => {
  try {
    console.log('Seeding admin users...');
    
    const adminRole = await Role.findOne({ name: 'admin' });
    const superAdminRole = await Role.findOne({ name: 'superadmin' });
    
    if (!adminRole || !superAdminRole) {
      throw new Error('Admin roles not found. Please seed roles first.');
    }

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminName = process.env.ADMIN_NAME || 'System Administrator';
    
    if (!adminEmail || !adminPassword) {
      throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in environment variables');
    }
    
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const hashedAdminPassword = await hashPassword(adminPassword);
      // Split admin name into firstName and lastName
      const nameParts = adminName.split(' ');
      const firstName = nameParts[0] || 'System';
      const lastName = nameParts.slice(1).join(' ') || 'Administrator';
      
      await User.create({
        firstName,
        lastName,
        email: adminEmail,
        password: hashedAdminPassword,
        role: adminRole._id,
        isActive: true,
        isApproved: true
      });
      console.log(`Created admin user: ${adminEmail}`);
    } else {
      console.log(`Admin user already exists: ${adminEmail}`);
    }
    
    const superAdminEmail = process.env.SUPER_ADMIN_EMAIL;
    const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD;
    const superAdminName = process.env.SUPER_ADMIN_NAME || 'Super Administrator';
    
    if (!superAdminEmail || !superAdminPassword) {
      throw new Error('SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must be set in environment variables');
    }
    
    const existingSuperAdmin = await User.findOne({ email: superAdminEmail });
    if (!existingSuperAdmin) {
      const hashedSuperAdminPassword = await hashPassword(superAdminPassword);
      // Split super admin name into firstName and lastName
      const nameParts = superAdminName.split(' ');
      const firstName = nameParts[0] || 'Super';
      const lastName = nameParts.slice(1).join(' ') || 'Administrator';
      
      await User.create({
        firstName,
        lastName,
        email: superAdminEmail,
        password: hashedSuperAdminPassword,
        role: superAdminRole._id,
        isActive: true,
        isApproved: true
      });
      console.log(`Created super admin user: ${superAdminEmail}`);
    } else {
      console.log(`Super admin user already exists: ${superAdminEmail}`);
    }
    
    console.log('Admin users seeding completed');
  } catch (error) {
    console.error('Error seeding admin users:', error.message);
    throw error;
  }
};

const seedDatabase = async () => {
  try {
    console.log('Starting database seeding...');
    
    await connectDB();
    
    await seedRoles();
    
    await seedAdminUsers();
    
    console.log('Database seeding completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Database seeding failed:', error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  seedDatabase();
}

module.exports = {
  seedRoles,
  seedAdminUsers,
  seedDatabase
};