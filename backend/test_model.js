
const mongoose = require('mongoose');
require('dotenv').config();

const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/noiseMonitor';

const UserModel = require('./models/UserModel');

mongoose.connect(mongoURI).then(async () => {
    console.log('Connected');
    try {
        const username = 'testuser_' + Date.now();
        const doc = new UserModel({ username, password: 'password123' });
        await doc.save();
        console.log('Saved successfully');
    } catch (err) {
        console.error('Error:', err);
    } finally {
        mongoose.connection.close();
    }
}).catch(console.error);
