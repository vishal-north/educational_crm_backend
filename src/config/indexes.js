const User = require('../models/User');
const Application = require('../models/Application');
const Course = require('../models/Course');
const University = require('../models/University');
const Document = require('../models/Document');
const Task = require('../models/Task');
const Commission = require('../models/Commission');
const Resource = require('../models/Resource');
const AuditLog = require('../models/AuditLog');
const ActivityLog = require('../models/ActivityLog');
const Country = require('../models/Country');
const Intake = require('../models/Intake');

const createIndexes = async () => {
  try {
    console.log('Creating database indexes...');

    // User collection indexes (email index is automatically created by unique: true)
    await User.collection.createIndex({ role: 1 });
    await User.collection.createIndex({ 'profile.phoneNumber': 1 });
    await User.collection.createIndex({ isActive: 1 });
    await User.collection.createIndex({ isApproved: 1 });
    await User.collection.createIndex({ createdAt: -1 });
    await User.collection.createIndex({ updatedAt: -1 });
    
    // Compound index for user queries
    await User.collection.createIndex({ role: 1, isActive: 1, isApproved: 1 });

    // Application collection indexes
    await Application.collection.createIndex({ student: 1 });
    await Application.collection.createIndex({ agent: 1 });
    await Application.collection.createIndex({ course: 1 });
    await Application.collection.createIndex({ status: 1 });
    await Application.collection.createIndex({ createdAt: -1 });
    await Application.collection.createIndex({ updatedAt: -1 });
    
    // Compound indexes for application queries
    await Application.collection.createIndex({ student: 1, status: 1 });
    await Application.collection.createIndex({ agent: 1, status: 1 });
    await Application.collection.createIndex({ status: 1, createdAt: -1 });
    await Application.collection.createIndex({ student: 1, course: 1 }, { unique: true });

    // Course collection indexes
    await Course.collection.createIndex({ university: 1 });
    await Course.collection.createIndex({ level: 1 });
    await Course.collection.createIndex({ fees: 1 });
    await Course.collection.createIndex({ name: 'text', description: 'text' });
    
    // Compound indexes for course search
    await Course.collection.createIndex({ university: 1, level: 1 });
    await Course.collection.createIndex({ level: 1, fees: 1 });

    // University collection indexes
    await University.collection.createIndex({ country: 1 });
    await University.collection.createIndex({ name: 'text' });

    // Document collection indexes
    await Document.collection.createIndex({ user: 1 });
    await Document.collection.createIndex({ application: 1 });
    await Document.collection.createIndex({ documentType: 1 });
    await Document.collection.createIndex({ createdAt: -1 });
    
    // Compound indexes for document queries
    await Document.collection.createIndex({ user: 1, application: 1 });
    await Document.collection.createIndex({ user: 1, documentType: 1 });

    // Task collection indexes
    await Task.collection.createIndex({ assignedTo: 1 });
    await Task.collection.createIndex({ status: 1 });
    await Task.collection.createIndex({ dueDate: 1 });
    await Task.collection.createIndex({ createdAt: -1 });
    
    // Compound indexes for task queries
    await Task.collection.createIndex({ assignedTo: 1, status: 1 });
    await Task.collection.createIndex({ status: 1, dueDate: 1 });
    await Task.collection.createIndex({ assignedTo: 1, dueDate: 1 });

    // Commission collection indexes
    await Commission.collection.createIndex({ agent: 1 });
    await Commission.collection.createIndex({ application: 1 });
    await Commission.collection.createIndex({ status: 1 });
    await Commission.collection.createIndex({ createdAt: -1 });
    
    // Compound indexes for commission queries
    await Commission.collection.createIndex({ agent: 1, status: 1 });
    await Commission.collection.createIndex({ agent: 1, createdAt: -1 });

    // Resource collection indexes
    await Resource.collection.createIndex({ createdBy: 1 });
    await Resource.collection.createIndex({ createdAt: -1 });
    await Resource.collection.createIndex({ title: 'text', content: 'text' });
    await Resource.collection.createIndex({ resourceType: 1 });
    await Resource.collection.createIndex({ category: 1 });
    await Resource.collection.createIndex({ category: 1, resourceType: 1 });

    // Country collection indexes (countryName and countryCode indexes are automatically created by unique: true)
    await Country.collection.createIndex({ numberOfUniversities: 1 });
    await Country.collection.createIndex({ numberOfStudents: 1 });
    await Country.collection.createIndex({ countryName: 'text' });

    // Intake collection indexes
    await Intake.collection.createIndex({ status: 1 });
    await Intake.collection.createIndex({ startDate: 1 });
    await Intake.collection.createIndex({ createdAt: -1 });
    
    // Compound indexes for intake queries
    await Intake.collection.createIndex({ status: 1, startDate: 1 });
    await Intake.collection.createIndex({ intakeName: 1, startDate: 1 }, { unique: true });

    // AuditLog collection indexes
    await AuditLog.collection.createIndex({ user: 1 });
    await AuditLog.collection.createIndex({ action: 1 });
    await AuditLog.collection.createIndex({ createdAt: -1 });
    
    // Compound indexes for audit log queries
    await AuditLog.collection.createIndex({ user: 1, createdAt: -1 });
    await AuditLog.collection.createIndex({ action: 1, createdAt: -1 });

    // ActivityLog collection indexes
    await ActivityLog.collection.createIndex({ user: 1 });
    await ActivityLog.collection.createIndex({ resourceType: 1 });
    await ActivityLog.collection.createIndex({ action: 1 });
    await ActivityLog.collection.createIndex({ createdAt: -1 });
    
    // Compound indexes for activity log queries
    await ActivityLog.collection.createIndex({ user: 1, createdAt: -1 });
    await ActivityLog.collection.createIndex({ resourceType: 1, action: 1 });
    await ActivityLog.collection.createIndex({ user: 1, resourceType: 1 });

    // TTL indexes for log cleanup (optional - logs older than 1 year)
    await AuditLog.collection.createIndex({ createdAt: 1 }, { expireAfterSeconds: 31536000 }); // 1 year
    await ActivityLog.collection.createIndex({ createdAt: 1 }, { expireAfterSeconds: 31536000 }); // 1 year

    console.log('Database indexes created successfully');
  } catch (error) {
    console.error('Error creating database indexes:', error);
    throw error;
  }
};

const dropIndexes = async () => {
  try {
    console.log('Dropping database indexes...');

    // Drop all indexes except _id (be careful in production)
    const collections = [
      User, Application, Course, University, Document, 
      Task, Commission, Resource, AuditLog, ActivityLog,
      Country, Intake
    ];

    for (const collection of collections) {
      try {
        await collection.collection.dropIndexes();
        console.log(`Dropped indexes for ${collection.modelName}`);
      } catch (error) {
        console.log(`No indexes to drop for ${collection.modelName} or error:`, error.message);
      }
    }

    console.log('Database indexes dropped successfully');
  } catch (error) {
    console.error('Error dropping database indexes:', error);
    throw error;
  }
};

const listIndexes = async () => {
  try {
    console.log('Listing database indexes...');

    const collections = [
      { model: User, name: 'User' },
      { model: Application, name: 'Application' },
      { model: Course, name: 'Course' },
      { model: University, name: 'University' },
      { model: Document, name: 'Document' },
      { model: Task, name: 'Task' },
      { model: Commission, name: 'Commission' },
      { model: Resource, name: 'Resource' },
      { model: AuditLog, name: 'AuditLog' },
      { model: ActivityLog, name: 'ActivityLog' },
      { model: Country, name: 'Country' },
      { model: Intake, name: 'Intake' }
    ];

    const indexInfo = {};

    for (const { model, name } of collections) {
      try {
        const indexes = await model.collection.listIndexes().toArray();
        indexInfo[name] = indexes.map(index => ({
          name: index.name,
          key: index.key,
          unique: index.unique || false,
          sparse: index.sparse || false,
          expireAfterSeconds: index.expireAfterSeconds
        }));
      } catch (error) {
        console.log(`Error listing indexes for ${name}:`, error.message);
        indexInfo[name] = [];
      }
    }

    return indexInfo;
  } catch (error) {
    console.error('Error listing database indexes:', error);
    throw error;
  }
};

module.exports = {
  createIndexes,
  dropIndexes,
  listIndexes
};