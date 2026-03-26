/**
 * settings.js — Settings page controller
 */

document.addEventListener('DOMContentLoaded', () => {
    // Load saved settings
    const saved = JSON.parse(localStorage.getItem('noiseMonitorSettings') || '{}');

    if (saved.zone) {
        document.querySelectorAll('input[name="zone"]').forEach(r => {
            r.checked = (r.value === saved.zone);
        });
    }
    if (saved.anomalyAlerts !== undefined)
        document.getElementById('anomalyAlertToggle').checked = saved.anomalyAlerts;
    if (saved.prediction !== undefined)
        document.getElementById('predictionToggle').checked = saved.prediction;
    if (saved.emailNotif !== undefined)
        document.getElementById('emailNotifToggle').checked = saved.emailNotif;
    if (saved.interval)
        document.getElementById('intervalSelect').value = saved.interval;

    // Zone radio style updates
    document.querySelectorAll('input[name="zone"]').forEach(radio => {
        radio.addEventListener('change', () => {
            document.querySelectorAll('input[name="zone"]').forEach(r => {
                r.closest('label').style.borderColor = r.checked ? 'var(--accent-blue)' : 'var(--border-color)';
                r.closest('label').style.background  = r.checked ? 'rgba(59,130,246,0.1)' : 'rgba(255,255,255,0.03)';
            });
        });
    });

    // Save button
    document.getElementById('saveSettingsBtn')?.addEventListener('click', () => {
        const settings = {
            zone:          document.querySelector('input[name="zone"]:checked')?.value || 'Urban Zone A',
            anomalyAlerts: document.getElementById('anomalyAlertToggle').checked,
            prediction:    document.getElementById('predictionToggle').checked,
            emailNotif:    document.getElementById('emailNotifToggle').checked,
            interval:      document.getElementById('intervalSelect').value,
        };
        localStorage.setItem('noiseMonitorSettings', JSON.stringify(settings));

        const msg = document.getElementById('settingsSavedMsg');
        msg.style.display = 'block';
        setTimeout(() => { msg.style.display = 'none'; }, 3000);
    });

    // Logout
    document.getElementById('logoutBtn')?.addEventListener('click', () => {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        window.location.href = 'login.html';
    });
});
