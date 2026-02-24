const ctx = document.getElementById('noiseChart').getContext('2d');
let chartsData = {
    labels: [],
    datasets: [{
        label: 'Noise Level (dB)',
        data: [],
        borderColor: '#3498db',
        tension: 0.4,
        fill: true,
        backgroundColor: 'rgba(52, 152, 219, 0.2)'
    }]
};

const noiseChart = new Chart(ctx, {
    type: 'line',
    data: chartsData,
    options: {
        responsive: true,
        plugins: {
            legend: {
                labels: {
                    color: '#333'
                }
            }
        },
        scales: {
            x: {
                ticks: { color: '#333' },
                grid: { color: '#ddd' }
            },
            y: {
                beginAtZero: true,
                suggestedMax: 100,
                ticks: { color: '#333' },
                grid: { color: '#ddd' }
            }
        }
    }
});

function updateDashboard() {
    fetch('/api/noise/history')
        .then(response => response.json())
        .then(data => {
            if (data.length > 0) {
                // Update Chart
                // Reverse to show oldest to newest left to right
                const reversedData = [...data].reverse();

                noiseChart.data.labels = reversedData.map(d => new Date(d.timestamp).toLocaleTimeString());
                noiseChart.data.datasets[0].data = reversedData.map(d => d.level);
                noiseChart.update();

                // Update Current Status (Latest data is first in the original response if sorted desc, but let's check)
                // The API returns sorted by timestamp desc, so index 0 is latest.
                const latest = data[0];
                document.getElementById('current-db').textContent = `${latest.level.toFixed(1)} dB`;
                document.getElementById('current-status').textContent = latest.classification;

                // Color coding
                const statusEl = document.getElementById('current-status');
                const dbEl = document.getElementById('current-db');
                const alertBox = document.getElementById('alert-box');
                const alertMsg = document.getElementById('alert-message');

                statusEl.className = 'gauge-label'; // reset
                alertBox.className = 'card alert-card'; // reset

                if (latest.classification === 'High') {
                    statusEl.classList.add('status-high');
                    dbEl.style.color = '#e74c3c';
                    alertBox.classList.add('high-alert');
                    alertMsg.textContent = 'WARNING: High Noise Levels Detected!';
                } else if (latest.classification === 'Medium') {
                    statusEl.classList.add('status-medium');
                    dbEl.style.color = '#f1c40f';
                    alertMsg.textContent = 'Moderate Noise Levels.';
                } else {
                    statusEl.classList.add('status-low');
                    dbEl.style.color = '#2ecc71';
                    alertMsg.textContent = 'Noise Levels Normal.';
                }

                document.getElementById('connection-status').textContent = 'Connected';
                document.getElementById('connection-status').style.color = '#2ecc71';

                // Update Table
                const tableBody = document.getElementById('data-table-body');
                tableBody.innerHTML = ''; // Clear existing rows

                // Show last 10 entries in table (descending order)
                data.slice(0, 10).forEach(entry => {
                    const row = document.createElement('tr');
                    const date = new Date(entry.timestamp).toLocaleString();

                    row.innerHTML = `
                        <td>${date}</td>
                        <td style="font-weight:bold; color: ${getColorForLevel(entry.classification)}">${entry.level.toFixed(2)}</td>
                        <td><span class="badge ${getBadgeClass(entry.classification)}">${entry.classification}</span></td>
                        <td>${entry.location || 'N/A'}</td>
                    `;
                    tableBody.appendChild(row);
                });
            }
        })
        .catch(err => {
            console.error('Error fetching data:', err);
            document.getElementById('connection-status').textContent = 'Disconnected';
            document.getElementById('connection-status').style.color = '#e74c3c';
        });
}

function getColorForLevel(classification) {
    if (classification === 'High') return '#e74c3c';
    if (classification === 'Medium') return '#f1c40f';
    return '#2ecc71';
}

function getBadgeClass(classification) {
    if (classification === 'High') return 'status-high';
    if (classification === 'Medium') return 'status-medium';
    return 'status-low';
}

// Poll every 2 seconds
setInterval(updateDashboard, 2000);
updateDashboard();

// Logout functionality
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        window.location.href = 'login.html';
    });
}


