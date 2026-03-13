const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config(); // Load environment variables
const noiseRoutes = require('./routes/noiseRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Serve static files from the frontend directory
const path = require('path');
app.use(express.static(path.join(__dirname, '../frontend')));

// Database Connection
const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/noiseMonitor';

mongoose.connect(mongoURI).then(() => {
    console.log('Connected to MongoDB Atlas / Local');
}).catch(err => {
    console.log('------------------------------------------------');
    console.log('MongoDB connection failed:', err.message);
    console.log('Running in DEMO MODE (In-Memory Storage)');
    console.log('Propable Cause: Check your .env file or local MongoDB service.');
    console.log('------------------------------------------------');
});

// Routes
app.use('/api', noiseRoutes);
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/user', require('./routes/userRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Server started at ${new Date().toISOString()}`);
});
