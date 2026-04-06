/**
 * auth.js — MongoDB-backed Authentication via REST API
 * ======================================================
 * Calls /api/auth/register and /api/auth/login on the backend.
 * Backend stores users in MongoDB Atlas with bcrypt-hashed passwords.
 * On success, stores the JWT token from the server in localStorage.
 */

// Auto-detect the API base URL:
// - On Vercel (or any deployed host): same origin, e.g. https://your-app.vercel.app/api/auth
// - On local dev: http://localhost:5000/api/auth
const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000/api/auth'
    : '/api/auth';

document.addEventListener('DOMContentLoaded', () => {
    const loginForm  = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const messageDiv = document.getElementById('message');

    // ── Helpers ──────────────────────────────────────────────
    function showMessage(text, type) {
        if (!messageDiv) return;
        messageDiv.textContent = text;
        messageDiv.className = 'message ' + type; // 'error' or 'success'
        messageDiv.style.display = 'block';
    }

    function setLoading(btn, loading) {
        if (!btn) return;
        btn.disabled = loading;
        btn.style.opacity = loading ? '0.7' : '1';
        if (loading) {
            btn.dataset.orig = btn.innerHTML;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin" style="margin-right:8px;"></i>Please wait…';
        } else {
            btn.innerHTML = btn.dataset.orig || btn.innerHTML;
        }
    }

    // ── LOGIN ─────────────────────────────────────────────────
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = loginForm.username.value.trim();
            const password = loginForm.password.value;
            const btn = loginForm.querySelector('button[type="submit"]');

            if (!username || !password) {
                showMessage('Please enter your username and password.', 'error');
                return;
            }

            setLoading(btn, true);

            try {
                const res = await fetch(`${API_BASE}/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });

                const data = await res.json();

                if (res.ok && data.token) {
                    // Store JWT token returned by server
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('username', data.username || username);
                    showMessage('Login successful! Redirecting…', 'success');
                    setTimeout(() => { window.location.href = 'index.html'; }, 700);
                } else {
                    const msg = data.error || 'Login failed. Please try again.';
                    showMessage(msg === 'Invalid credentials'
                        ? 'Incorrect username or password.'
                        : msg, 'error');
                    setLoading(btn, false);
                }

            } catch (err) {
                console.error('Login fetch error:', err);
                showMessage('Cannot reach server. Check your connection.', 'error');
                setLoading(btn, false);
            }
        });
    }

    // ── SIGN UP ───────────────────────────────────────────────
    if (signupForm) {
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = signupForm.username.value.trim();
            const password = signupForm.password.value;
            const btn = signupForm.querySelector('button[type="submit"]');

            if (!username || !password) {
                showMessage('Please fill in all fields.', 'error');
                return;
            }
            if (username.length < 3) {
                showMessage('Username must be at least 3 characters.', 'error');
                return;
            }
            if (password.length < 4) {
                showMessage('Password must be at least 4 characters.', 'error');
                return;
            }

            setLoading(btn, true);

            try {
                const res = await fetch(`${API_BASE}/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });

                const data = await res.json();

                if (res.ok) {
                    showMessage('Account created! Redirecting to login…', 'success');
                    setTimeout(() => { window.location.href = 'login.html'; }, 1200);
                } else {
                    const msg = data.error || data.details || 'Registration failed.';
                    showMessage(
                        msg.includes('duplicate') || msg.includes('E11000')
                            ? 'Username already taken. Please choose another.'
                            : msg,
                        'error'
                    );
                    setLoading(btn, false);
                }

            } catch (err) {
                console.error('Register fetch error:', err);
                showMessage('Cannot reach server. Check your connection.', 'error');
                setLoading(btn, false);
            }
        });
    }

    // ── LOGOUT ────────────────────────────────────────────────
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('token');
            localStorage.removeItem('username');
            window.location.href = 'login.html';
        });
    }
});
