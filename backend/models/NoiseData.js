const mongoose = require('mongoose');

const noiseDataSchema = new mongoose.Schema({
    level: {
        type: Number,
        required: true
    },
    classification: {
        type: String,
        enum: ['Low', 'Medium', 'High'],
        required: true
    },
    timestamp: {
        type: Date,
        default: Date.now
    },
    location: {
        type: String,
        default: 'Main Sensor'
    }
});

module.exports = mongoose.model('NoiseData', noiseDataSchema);
