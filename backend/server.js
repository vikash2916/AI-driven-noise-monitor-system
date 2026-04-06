const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config(); // Load environment variables

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database Connection (non-blocking – app runs in demo mode if DB is unavailable)
const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/noiseMonitor';

mongoose.connect(mongoURI).then(() => {
    console.log('Connected to MongoDB Atlas / Local');
}).catch(err => {
    console.log('------------------------------------------------');
    console.log('MongoDB connection failed:', err.message);
    console.log('Running in DEMO MODE (In-Memory Storage)');
    console.log('Probable Cause: Set MONGO_URI in environment variables.');
    console.log('------------------------------------------------');
});

// Routes
app.use('/api', require('./routes/noiseRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/user', require('./routes/userRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'demo-mode'
    });
});

// Start Server (only when running directly, not via Vercel serverless)
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
        console.log(`Server started at ${new Date().toISOString()}`);
    });
}

// Export for Vercel serverless deployment
module.exports = app;
