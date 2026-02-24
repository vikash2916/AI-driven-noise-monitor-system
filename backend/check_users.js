const mongoose = require('mongoose');
const User = require('./models/UserModel');
require('dotenv').config();

const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/noiseMonitor';

mongoose.connect(mongoURI).then(async () => {
    console.log('Connected to MongoDB');

    try {
        const users = await User.find({});
        console.log('\n--- Registered Users ---');
        if (users.length === 0) {
            console.log('No users found.');
        } else {
            users.forEach(user => {
                console.log(`ID: ${user._id}`);
                console.log(`Username: ${user.username}`);
                console.log(`Password (Hash): ${user.password}`);
                console.log('------------------------');
            });
        }
    } catch (err) {
        console.error('Error fetching users:', err);
    } finally {
        mongoose.disconnect();
        console.log('\nDisconnected.');
    }
}).catch(err => {
    console.error('MongoDB connection failed:', err.message);
});
