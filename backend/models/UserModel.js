
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    devices: [{
        deviceId: { type: String, required: true },
        name: { type: String },
        addedAt: { type: Date, default: Date.now }
    }]
});

module.exports = mongoose.model('UserModel', userSchema);
