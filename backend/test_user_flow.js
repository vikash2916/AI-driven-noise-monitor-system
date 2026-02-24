const axios = require('axios');

const API_URL = 'http://localhost:5000/api';
const TEST_USER = {
    username: 'testuser_' + Date.now(),
    password: 'password123'
};

const DEVICE_ID = 'ESP32-TEST-001';

async function runTest() {
    try {
        console.log('1. Registering User...');
        await axios.post(`${API_URL}/auth/register`, TEST_USER);
        console.log('   User registered.');

        console.log('2. Logging In...');
        const loginRes = await axios.post(`${API_URL}/auth/login`, TEST_USER);
        const token = loginRes.data.token;
        console.log('   Logged in. Token received.');

        const config = {
            headers: { Authorization: `Bearer ${token}` }
        };

        console.log('3. Fetching Profile...');
        const profileRes = await axios.get(`${API_URL}/user/profile`, config);
        console.log('   Profile fetched:', profileRes.data.username);
        if (profileRes.data.devices.length !== 0) throw new Error('Expected 0 devices');

        console.log('4. Adding Device...');
        await axios.post(`${API_URL}/user/device`, {
            deviceId: DEVICE_ID,
            name: 'Test Device'
        }, config);
        console.log('   Device added.');

        console.log('5. Verifying Device in Profile...');
        const profileRes2 = await axios.get(`${API_URL}/user/profile`, config);
        const devices = profileRes2.data.devices;
        console.log('   Devices found:', devices.length);
        if (devices.length !== 1 || devices[0].deviceId !== DEVICE_ID) throw new Error('Device verification failed');

        console.log('6. Removing Device...');
        await axios.delete(`${API_URL}/user/device/${DEVICE_ID}`, config);
        console.log('   Device removed.');

        console.log('7. Final Verification...');
        const profileRes3 = await axios.get(`${API_URL}/user/profile`, config);
        if (profileRes3.data.devices.length !== 0) throw new Error('Device removal verification failed');

        console.log('✅ TEST PASSED SUCCESSFULLY');

    } catch (error) {
        console.error('❌ TEST FAILED:', error.response ? error.response.data : error.message);
        process.exit(1);
    }
}

runTest();
