/**
 * profile.js — Profile page controller
 * Handles user info display and AI monitoring zone management.
 */

document.addEventListener('DOMContentLoaded', async () => {
    const token           = localStorage.getItem('token');
    const addDeviceMsg    = document.getElementById('addDeviceMessage');
    const deviceList      = document.getElementById('deviceList');

    // ── Show username from JWT / localStorage ───────────────
    const savedUser = localStorage.getItem('username');
    if (savedUser) {
        document.getElementById('usernameDisplay').textContent = savedUser;
        document.getElementById('avatarInitial').textContent   = savedUser[0].toUpperCase();
    }

    // ── Fetch profile from backend ──────────────────────────
    try {
        const res = await fetch('http://localhost:5000/api/user/profile', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            const user = await res.json();
            document.getElementById('usernameDisplay').textContent = user.username;
            document.getElementById('avatarInitial').textContent   = user.username[0].toUpperCase();
            document.getElementById('userIdDisplay').textContent   = user._id;
            renderDevices(user.devices || []);
        } else {
            deviceList.innerHTML = emptyState('Backend offline — using AI-only mode.');
            document.getElementById('userIdDisplay').textContent = 'Offline';
        }
    } catch {
        deviceList.innerHTML = emptyState('Server not reachable — AI Engine still active.');
        document.getElementById('userIdDisplay').textContent = 'Offline';
    }

    // ── Add Zone ────────────────────────────────────────────
    document.getElementById('addDeviceBtn')?.addEventListener('click', async () => {
        const deviceId = document.getElementById('deviceIdInput').value.trim();
        const name     = document.getElementById('deviceNameInput').value.trim();
        if (!deviceId) { showMsg('Zone ID is required.', 'var(--accent-red)'); return; }

        try {
            const res = await fetch('http://localhost:5000/api/user/device', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ deviceId, name })
            });
            if (res.ok) {
                const updated = await res.json();
                renderDevices(updated);
                showMsg('Zone added successfully! ✅', 'var(--accent-green)');
                document.getElementById('deviceIdInput').value  = '';
                document.getElementById('deviceNameInput').value = '';
            } else {
                const d = await res.json();
                showMsg(d.error || 'Failed to add zone.', 'var(--accent-red)');
            }
        } catch {
            showMsg('Server offline — cannot save zone.', 'var(--accent-yellow)');
        }
    });

    // ── Render devices ───────────────────────────────────────
    function renderDevices(devices) {
        if (!devices || devices.length === 0) {
            deviceList.innerHTML = emptyState('No zones registered yet. Add one above.');
            return;
        }
        deviceList.innerHTML = devices.map(d => `
            <div class="device-item">
                <div>
                    <div class="device-name">${d.name || 'Unnamed Zone'}</div>
                    <div class="device-id">ID: ${d.deviceId}</div>
                </div>
                <button class="btn-delete" data-id="${d.deviceId}">
                    <i class="fas fa-trash"></i> Remove
                </button>
            </div>
        `).join('');

        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', async e => {
                const id = e.currentTarget.getAttribute('data-id');
                if (confirm('Remove this monitoring zone?')) await removeDevice(id);
            });
        });
    }

    async function removeDevice(deviceId) {
        try {
            const res = await fetch(`http://localhost:5000/api/user/device/${deviceId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const updated = await res.json();
                renderDevices(updated);
                showMsg('Zone removed.', 'var(--accent-green)');
            } else {
                showMsg('Failed to remove zone.', 'var(--accent-red)');
            }
        } catch {
            showMsg('Server offline.', 'var(--accent-yellow)');
        }
    }

    function showMsg(msg, color) {
        addDeviceMsg.textContent  = msg;
        addDeviceMsg.style.color  = color;
        setTimeout(() => { addDeviceMsg.textContent = ''; }, 3000);
    }

    function emptyState(text) {
        return `<div style="text-align:center;color:var(--text-muted);padding:30px 0;font-size:0.88rem;">
            <i class="fas fa-circle-exclamation" style="display:block;font-size:1.5rem;margin-bottom:8px;"></i>
            ${text}
        </div>`;
    }

    // ── Logout ───────────────────────────────────────────────
    document.getElementById('logoutBtn')?.addEventListener('click', () => {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        window.location.href = 'login.html';
    });
});
