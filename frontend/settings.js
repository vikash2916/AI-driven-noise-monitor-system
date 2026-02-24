document.addEventListener('DOMContentLoaded', () => {
    const logoutBtn = document.getElementById('logoutBtn');
    const emailNotifToggle = document.getElementById('emailNotifToggle');
    const saveSettingsBtn = document.getElementById('saveSettingsBtn');

    // Logout functionality
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('token');
        window.location.href = 'login.html';
    });



    if (saveSettingsBtn) {
        saveSettingsBtn.addEventListener('click', () => {
            // Include saving other settings here if backend supported
            alert('Settings Saved!');
        });
    }



    // Email Notification Toggle (Mock)
    emailNotifToggle.addEventListener('change', () => {
        if (emailNotifToggle.checked) {
            alert('Email notifications enabled (Mock)');
        } else {
            alert('Email notifications disabled (Mock)');
        }
    });
});
