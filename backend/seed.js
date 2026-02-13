
const mongoose = require('mongoose');
require('dotenv').config();
const NoiseData = require('./models/NoiseData');

const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/noiseMonitor';

mongoose.connect(mongoURI)
    .then(() => console.log('Connected to MongoDB for Seeding'))
    .catch(err => {
        console.error('Connection error', err);
        process.exit(1);
    });

const sampleData = [];
const now = new Date();

for (let i = 0; i < 50; i++) {
    // Generate data for the last 50 minutes
    const time = new Date(now.getTime() - i * 60000);
    const level = Math.floor(Math.random() * 60) + 40; // Random level between 40 and 100 dB
    let classification = 'Low';

    if (level > 60 && level <= 85) classification = 'Medium';
    if (level > 85) classification = 'High';

    sampleData.push({
        level,
        classification,
        timestamp: time,
        location: 'Main Sensor'
    });
}

const seedDB = async () => {
    try {
        await NoiseData.deleteMany({});
        console.log('Cleared existing data');
        await NoiseData.insertMany(sampleData);
        console.log(`Inserted ${sampleData.length} records`);
        console.log('Sample Data Preview:', sampleData[0]);
        mongoose.connection.close();
    } catch (error) {
        console.error('Error seeding database:', error);
        mongoose.connection.close();
    }
};

seedDB();
