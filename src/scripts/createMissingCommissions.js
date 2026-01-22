const mongoose = require('mongoose');
const Application = require('../models/Application');
const Commission = require('../models/Commission');
const Course = require('../models/Course');
const University = require('../models/University');
const User = require('../models/User');
const Role = require('../models/Role');
require('dotenv').config();

/**
 * Script to create commissions for approved applications that have an agent but no commission
 */
async function createMissingCommissions() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find all approved applications with an agent
    const approvedApplications = await Application.find({
      status: 'approved',
      agent: { $exists: true, $ne: null }
    }).populate({
      path: 'course',
      select: 'name fees',
      populate: {
        path: 'university',
        select: 'name'
      }
    }).populate('agent', 'name email')
      .populate('student', 'name email');

    console.log(`Found ${approvedApplications.length} approved applications with agents`);

    let commissionsCreated = 0;
    let commissionsSkipped = 0;

    for (const application of approvedApplications) {
      // Check if commission already exists
      const existingCommission = await Commission.findOne({
        application: application._id
      });

      if (existingCommission) {
        console.log(`- Application ${application._id}: Commission already exists`);
        commissionsSkipped++;
        continue;
      }

      // Calculate commission
      const courseFees = application.course?.fees || 0;
      const commissionRate = 0.05; // 5%
      const minCommission = 100;
      const commissionAmount = Math.max(courseFees * commissionRate, minCommission);

      // Create commission
      await Commission.create({
        agent: application.agent._id,
        application: application._id,
        amount: commissionAmount,
        status: 'pending'
      });

      commissionsCreated++;
      console.log(`✓ Created commission for application ${application._id}`);
      console.log(`  Agent: ${application.agent.name} (${application.agent.email})`);
      console.log(`  Student: ${application.student.name}`);
      console.log(`  Course: ${application.course.name}`);
      console.log(`  Amount: $${commissionAmount}`);
    }

    console.log('\n=== Summary ===');
    console.log(`Commissions created: ${commissionsCreated}`);
    console.log(`Commissions skipped (already exist): ${commissionsSkipped}`);

    await mongoose.connection.close();
    console.log('\nDatabase connection closed');
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

createMissingCommissions();
