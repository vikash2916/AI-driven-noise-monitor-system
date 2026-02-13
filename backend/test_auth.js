
const http = require('http');

function post(path, data) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 5000,
            path: '/api/auth' + path,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data)
            }
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, data: JSON.parse(body) });
                } catch (e) {
                    resolve({ status: res.statusCode, data: body });
                }
            });
        });

        req.on('error', (e) => reject(e));
        req.write(data);
        req.end();
    });
}

async function testAuth() {
    const username = 'testuser_' + Date.now();
    const password = 'password123';
    const payload = JSON.stringify({ username, password });

    console.log(`Testing with user: ${username}`);

    try {
        // 1. Register
        const regRes = await post('/register', payload);
        console.log('Registration:', regRes.status, regRes.data);

        // 2. Login
        const loginRes = await post('/login', payload);
        console.log('Login:', loginRes.status, loginRes.data.token ? 'Token received' : 'No token');

    } catch (error) {
        console.error('Error:', error);
    }
}

testAuth();
