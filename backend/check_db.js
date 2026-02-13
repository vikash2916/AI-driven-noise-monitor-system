
const mongoose = require('mongoose');
require('dotenv').config();
const NoiseData = require('./models/NoiseData');

const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/noiseMonitor';

mongoose.connect(mongoURI)
    .then(async () => {
        console.log('Connected to MongoDB');
        const count = await NoiseData.countDocuments();
        console.log(`Total records in 'NoiseData' collection: ${count}`);

        if (count > 0) {
            const data = await NoiseData.find().limit(5).sort({ timestamp: -1 });
            console.log('Latest 5 records:', data);
        } else {
            console.log('No data found. Seed might have failed or collection name is different.');
        }
        mongoose.connection.close();
    })
    .catch(err => {
        console.error('Connection error', err);
        process.exit(1);
    });
