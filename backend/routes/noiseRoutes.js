const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const NoiseData = require('../models/NoiseData');

// In-memory storage for demo mode (when DB is not connected)
let mockDb = [];

function isDbConnected() {
    return mongoose.connection.readyState === 1;
}

// POST: Save new noise data
router.post('/noise', async (req, res) => {
    try {
        const { level, classification, location } = req.body;

        if (isDbConnected()) {
            const newNoiseData = new NoiseData({
                level,
                classification,
                location
            });
            const savedData = await newNoiseData.save();
            res.status(201).json(savedData);
        } else {
            // Fallback to in-memory storage
            const newData = {
                level,
                classification,
                location,
                timestamp: new Date(),
                _id: new Date().getTime().toString() // Mock ID
            };
            mockDb.push(newData);
            // Keep size manageable
            if (mockDb.length > 100) mockDb.shift();

            console.log('Saved to in-memory DB:', newData);
            res.status(201).json(newData);
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET: Get latest noise data
router.get('/noise', async (req, res) => {
    try {
        if (isDbConnected()) {
            const latestData = await NoiseData.findOne().sort({ timestamp: -1 });
            res.json(latestData);
        } else {
            // Get latest from mockDb
            const latestData = mockDb.length > 0 ? mockDb[mockDb.length - 1] : null;
            res.json(latestData);
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET: Get historical data (last 20 entries)
router.get('/noise/history', async (req, res) => {
    try {
        if (isDbConnected()) {
            const history = await NoiseData.find().sort({ timestamp: -1 }).limit(20);
            res.json(history);
        } else {
            // Get last 20 from mockDb
            // Remember mockDb is oldest to newest, so we take from end and reverse
            const history = [...mockDb].reverse().slice(0, 20);
            res.json(history);
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
