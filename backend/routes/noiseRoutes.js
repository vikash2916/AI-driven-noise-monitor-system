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

// GET: Weekly Trend (Last 7 Days)
router.get('/noise/weekly-trend', async (req, res) => {
    try {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        if (isDbConnected()) {
            const result = await NoiseData.aggregate([
                { $match: { timestamp: { $gte: sevenDaysAgo } } },
                {
                    $group: {
                        _id: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } },
                        averageLevel: { $avg: "$level" }
                    }
                },
                { $sort: { _id: 1 } }
            ]);

            // Format for Chart.js
            const labels = [];
            const data = [];
            // Fill in missing days if needed (simple version for now)
            result.forEach(item => {
                labels.push(new Date(item._id).toLocaleDateString('en-US', { weekday: 'short' }));
                data.push(item.averageLevel);
            });

            res.json({ labels, data });

        } else {
            // Mock Data for Demo
            res.json({
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                data: [45, 52, 48, 60, 55, 65, 50]
            });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET: Daily Distribution (Today)
router.get('/noise/daily-distribution', async (req, res) => {
    try {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        if (isDbConnected()) {
            const result = await NoiseData.aggregate([
                { $match: { timestamp: { $gte: startOfDay } } },
                {
                    $group: {
                        _id: "$classification",
                        count: { $sum: 1 }
                    }
                }
            ]);

            const distribution = { Low: 0, Medium: 0, High: 0 };
            let total = 0;
            result.forEach(item => {
                distribution[item._id] = item.count;
                total += item.count;
            });

            // Calculate percentages
            const data = [
                total ? Math.round((distribution.Low / total) * 100) : 0,
                total ? Math.round((distribution.Medium / total) * 100) : 0,
                total ? Math.round((distribution.High / total) * 100) : 0
            ];

            res.json({ labels: ['Low', 'Medium', 'High'], data });

        } else {
            // Mock Data
            res.json({
                labels: ['Low', 'Medium', 'High'],
                data: [60, 30, 10]
            });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET: Sensor Health
router.get('/noise/sensor-health', (req, res) => {
    // Mock Health Check
    res.json({
        status: 'Operational',
        uptime: '99.9%',
        lastMaintenance: '2 days ago'
    });
});

module.exports = router;
