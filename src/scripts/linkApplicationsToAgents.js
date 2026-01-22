const mongoose = require('mongoose');
const Application = require('../models/Application');
const User = require('../models/User');
const Commission = require('../models/Commission');
const AuditLog = require('../models/AuditLog');
const Role = require('../models/Role');
const Course = require('../models/Course');
require('dotenv').config();

/**
 * Script to link applications to agents based on who created the student
 * and create commissions for approved applications
 */
async function linkApplicationsToAgents() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find all applications without an agent
    const applicationsWithoutAgent = await Application.find({ agent: { $exists: false } })
      .populate('student', '_id createdBy');

    console.log(`Found ${applicationsWithoutAgent.length} applications without agent`);

    let updated = 0;
    let commissionsCreated = 0;

    for (const application of applicationsWithoutAgent) {
      let agentId = null;

      // Check if student exists
      if (!application.student) {
        console.log(`✗ Application ${application._id} has no student (student may have been deleted)`);
        continue;
      }

      // First check if student has createdBy field
      if (application.student.createdBy) {
        agentId = application.student.createdBy;
        console.log(`Found agent ${agentId} from student.createdBy`);
      } else {
        // Fallback: check audit log
        const auditLog = await AuditLog.findOne({
          action: 'USER_CREATED',
          'details.createdUserId': application.student._id,
          'details.createdUserRole': 'student'
        });

        if (auditLog) {
          agentId = auditLog.user;
          console.log(`Found agent ${agentId} from audit log`);
        }
      }

      if (agentId) {
        // Verify the agent exists and is actually an agent
        const agent = await User.findById(agentId).populate('role', 'name');
        
        if (agent && agent.role.name === 'agent') {
          // Update application with agent
          application.agent = agentId;
          await application.save();
          updated++;
          console.log(`✓ Linked application ${application._id} to agent ${agentId}`);

          // If application is approved, create commission
          if (application.status === 'approved') {
            // Check if commission already exists
            const existingCommission = await Commission.findOne({
              application: application._id
            });

            if (!existingCommission) {
              // Populate course to get fees
              await application.populate({
                path: 'course',
                select: 'fees'
              });

              const courseFees = application.course?.fees || 0;
              const commissionRate = 0.05; // 5%
              const minCommission = 100;
              const commissionAmount = Math.max(courseFees * commissionRate, minCommission);

              await Commission.create({
                agent: agentId,
                application: application._id,
                amount: commissionAmount,
                status: 'pending'
              });

              commissionsCreated++;
              console.log(`  ✓ Created commission: ${commissionAmount}`);
            } else {
              console.log(`  - Commission already exists`);
            }
          }
        } else {
          console.log(`✗ Agent ${agentId} not found or not an agent role`);
        }
      } else {
        console.log(`✗ No agent found for application ${application._id}`);
      }
    }

    console.log('\n=== Summary ===');
    console.log(`Applications updated: ${updated}`);
    console.log(`Commissions created: ${commissionsCreated}`);

    await mongoose.connection.close();
    console.log('\nDatabase connection closed');
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

linkApplicationsToAgents();
