/**
 * auth.js — Browser-only Authentication
 * No backend required. Uses localStorage to store user accounts.
 * This is a pure AI / simulation project with no server dependency.
 */

document.addEventListener('DOMContentLoaded', () => {
    const loginForm  = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const messageDiv = document.getElementById('message');

    // ── Helpers ──────────────────────────────────────────────
    function getUsers() {
        try { return JSON.parse(localStorage.getItem('noiseai_users') || '{}'); }
        catch(e) { return {}; }
    }

    function saveUsers(users) {
        localStorage.setItem('noiseai_users', JSON.stringify(users));
    }

    function showMessage(text, type) {
        if (!messageDiv) return;
        messageDiv.textContent = text;
        messageDiv.className = 'message ' + type;  // 'error' or 'success'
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
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = loginForm.username.value.trim();
            const password = loginForm.password.value;
            const btn = loginForm.querySelector('button[type="submit"]');

            if (!username || !password) {
                showMessage('Please enter your username and password.', 'error');
                return;
            }

            setLoading(btn, true);

            // Simulate brief processing delay
            setTimeout(() => {
                const users = getUsers();

                // Auto-create the "admin" account if this is a fresh install
                if (!users['admin']) {
                    users['admin'] = { password: 'admin', createdAt: new Date().toISOString() };
                    saveUsers(users);
                }

                if (users[username] && users[username].password === password) {
                    // Success — generate a simple session token
                    const token = btoa(username + ':' + Date.now());
                    localStorage.setItem('token', token);
                    localStorage.setItem('username', username);
                    showMessage('Login successful! Redirecting…', 'success');
                    setTimeout(() => { window.location.href = 'index.html'; }, 700);
                } else if (!users[username]) {
                    showMessage('Account not found. Please sign up first.', 'error');
                    setLoading(btn, false);
                } else {
                    showMessage('Incorrect password. Please try again.', 'error');
                    setLoading(btn, false);
                }
            }, 600);
        });
    }

    // ── SIGN UP ───────────────────────────────────────────────
    if (signupForm) {
        signupForm.addEventListener('submit', (e) => {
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

            setTimeout(() => {
                const users = getUsers();

                if (users[username]) {
                    showMessage('Username already taken. Please choose another.', 'error');
                    setLoading(btn, false);
                    return;
                }

                users[username] = { password, createdAt: new Date().toISOString() };
                saveUsers(users);

                showMessage('Account created! Redirecting to login…', 'success');
                setTimeout(() => { window.location.href = 'login.html'; }, 1200);
            }, 600);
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
