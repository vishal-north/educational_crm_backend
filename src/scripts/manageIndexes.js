#!/usr/bin/env node

require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/database');
const { createIndexes, dropIndexes, listIndexes } = require('../config/indexes');

const command = process.argv[2];

const main = async () => {
  try {
    await connectDB();
    console.log('Connected to database');

    switch (command) {
      case 'create':
        await createIndexes();
        break;
      
      case 'drop':
        await dropIndexes();
        break;
      
      case 'list':
        const indexes = await listIndexes();
        console.log('Database Indexes:');
        console.log(JSON.stringify(indexes, null, 2));
        break;
      
      case 'recreate':
        console.log('Recreating indexes...');
        await dropIndexes();
        await createIndexes();
        break;
      
      default:
        console.log('Usage: node manageIndexes.js [create|drop|list|recreate]');
        console.log('  create   - Create all database indexes');
        console.log('  drop     - Drop all database indexes (except _id)');
        console.log('  list     - List all current indexes');
        console.log('  recreate - Drop and recreate all indexes');
        process.exit(1);
    }

    console.log('Index management completed successfully');
  } catch (error) {
    console.error('Index management failed:', error);
    process.exit(1);
  } finally {
    await disconnectDB();
    process.exit(0);
  }
};

main();