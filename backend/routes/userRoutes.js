const express = require('express');
const router = express.Router();
const User = require('../models/UserModel');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key';

// Middleware to authenticate user
const authMiddleware = async (req, res, next) => {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Access denied. No token provided.' });

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = await User.findById(decoded.userId);
        if (!req.user) return res.status(401).json({ error: 'Invalid token.' });
        next();
    } catch (error) {
        res.status(400).json({ error: 'Invalid token.' });
    }
};

// Get User Profile
router.get('/profile', authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
});

// Add Device
router.post('/device', authMiddleware, async (req, res) => {
    try {
        const { deviceId, name } = req.body;
        if (!deviceId) return res.status(400).json({ error: 'Device ID is required' });

        const user = req.user;
        // Check if device already exists
        if (user.devices.some(d => d.deviceId === deviceId)) {
            return res.status(400).json({ error: 'Device already added' });
        }

        user.devices.push({ deviceId, name });
        await user.save();
        res.status(201).json(user.devices);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to add device' });
    }
});

// Remove Device
router.delete('/device/:deviceId', authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        user.devices = user.devices.filter(d => d.deviceId !== req.params.deviceId);
        await user.save();
        res.json(user.devices);
    } catch (error) {
        res.status(500).json({ error: 'Failed to remove device' });
    }
});

module.exports = router;
