require('dotenv').config();
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

const checkUsers = async () => {
  try {
    await connectDB();
    
    // Get the raw collection to see what's actually in the database
    const db = mongoose.connection.db;
    const usersCollection = db.collection('users');
    
    const users = await usersCollection.find({}).toArray();
    console.log('Existing users in database:');
    console.log(JSON.stringify(users, null, 2));
    
    // Check if there are any users without firstName/lastName
    const usersWithoutNewFields = await usersCollection.find({
      $or: [
        { firstName: { $exists: false } },
        { lastName: { $exists: false } }
      ]
    }).toArray();
    
    console.log('\nUsers without firstName/lastName:');
    console.log(JSON.stringify(usersWithoutNewFields, null, 2));
    
    process.exit(0);
  } catch (error) {
    console.error('Error checking users:', error);
    process.exit(1);
  }
};

checkUsers();