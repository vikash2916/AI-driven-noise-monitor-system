document.addEventListener('DOMContentLoaded', async () => {
    const logoutBtn = document.getElementById('logoutBtn');
    const token = localStorage.getItem('token');
    const deviceListFn = document.getElementById('deviceList');
    const addDeviceBtn = document.getElementById('addDeviceBtn');
    const addDeviceMessage = document.getElementById('addDeviceMessage');

    // Logout functionality
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('token');
        window.location.href = 'login.html';
    });



    // Fetch User Profile
    try {
        const response = await fetch('http://localhost:5000/api/user/profile', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const user = await response.json();
            document.getElementById('usernameDisplay').textContent = user.username;
            document.getElementById('userIdDisplay').textContent = user._id;
            renderDevices(user.devices);
        } else {
            // If auth fails
            localStorage.removeItem('token');
            window.location.href = 'login.html';
        }
    } catch (error) {
        console.error('Error fetching profile:', error);
    }

    // Add Device
    addDeviceBtn.addEventListener('click', async () => {
        const deviceId = document.getElementById('deviceIdInput').value;
        const name = document.getElementById('deviceNameInput').value;

        if (!deviceId) {
            showMessage('Device ID is required.', 'red');
            return;
        }

        try {
            const response = await fetch('http://localhost:5000/api/user/device', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ deviceId, name })
            });

            if (response.ok) {
                const updatedDevices = await response.json();
                renderDevices(updatedDevices);
                showMessage('Device added successfully!', 'green');
                document.getElementById('deviceIdInput').value = '';
                document.getElementById('deviceNameInput').value = '';
            } else {
                const data = await response.json();
                showMessage(data.error || 'Failed to add device', 'red');
            }
        } catch (error) {
            console.error(error);
            showMessage('Error adding device', 'red');
        }
    });

    function showMessage(msg, color) {
        addDeviceMessage.textContent = msg;
        addDeviceMessage.style.color = color;
        setTimeout(() => {
            addDeviceMessage.textContent = '';
        }, 3000);
    }

    // Render Devices
    function renderDevices(devices) {
        deviceListFn.innerHTML = '';
        if (devices.length === 0) {
            deviceListFn.innerHTML = '<p>No devices connected.</p>';
            return;
        }

        devices.forEach(device => {
            const deviceItem = document.createElement('div');
            deviceItem.className = 'device-item';
            deviceItem.innerHTML = `
                <div class="device-info">
                    <strong>${device.name || 'Unnamed Device'}</strong>
                    <span class="device-id">ID: ${device.deviceId}</span>
                </div>
                <button class="btn-delete" data-id="${device.deviceId}">Remove</button>
            `;
            deviceListFn.appendChild(deviceItem);
        });

        // Add Delete Event Listeners
        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const deviceId = e.target.getAttribute('data-id');
                if (confirm('Are you sure you want to remove this device?')) {
                    await removeDevice(deviceId);
                }
            });
        });
    }

    // Remove Device
    async function removeDevice(deviceId) {
        try {
            const response = await fetch(`http://localhost:5000/api/user/device/${deviceId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const updatedDevices = await response.json();
                renderDevices(updatedDevices);
                showMessage('Device removed.', 'green');
            } else {
                showMessage('Failed to remove device', 'red');
            }
        } catch (error) {
            console.error(error);
            showMessage('Error removing device', 'red');
        }
    }
});
