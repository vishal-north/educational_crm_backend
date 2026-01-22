const mongoose = require('mongoose');
const User = require('./src/models/User');

mongoose.connect('mongodb://localhost:27017/educational-crm')
  .then(() => {
    console.log('Connected to MongoDB');
    
    // Check if createdBy field exists in schema
    const schema = User.schema;
    const paths = schema.paths;
    
    console.log('\n=== User Schema Fields ===');
    console.log('createdBy exists:', 'createdBy' in paths);
    console.log('createdBy definition:', paths.createdBy);
    
    console.log('\n=== All top-level fields ===');
    Object.keys(paths).forEach(key => {
      if (!key.includes('.')) {
        console.log(`- ${key}: ${paths[key].instance}`);
      }
    });
    
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
