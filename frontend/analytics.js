document.addEventListener('DOMContentLoaded', () => {
    // Logout functionality
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('token');
            localStorage.removeItem('username');
            window.location.href = 'login.html';
        });
    }

    // Chart Configuration
    const textColor = '#333';
    const gridColor = '#ddd';

    const commonOptions = {
        responsive: true,
        plugins: {
            legend: {
                position: 'top',
                labels: {
                    color: textColor
                }
            },
        },
        scales: {
            x: {
                ticks: { color: textColor },
                grid: { color: gridColor, display: false } // Hide X grid for cleaner look
            },
            y: {
                ticks: { color: textColor },
                grid: { color: gridColor },
                beginAtZero: true
            }
        }
    };

    // 1. Weekly Trend Chart (Bar) Initialization
    const weeklyCtx = document.getElementById('weeklyTrendChart').getContext('2d');
    const weeklyChart = new Chart(weeklyCtx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Average Noise Level (dB)',
                data: [],
                backgroundColor: 'rgba(52, 152, 219, 0.6)',
                borderColor: 'rgba(52, 152, 219, 1)',
                borderWidth: 1
            }]
        },
        options: {
            ...commonOptions,
            scales: {
                y: {
                    beginAtZero: true,
                    suggestedMax: 100,
                    ticks: { color: textColor },
                    grid: { color: gridColor }
                },
                x: {
                    ticks: { color: textColor },
                    grid: { display: false }
                }
            }
        }
    });

    // 2. Daily Distribution Chart (Doughnut) Initialization
    const dailyCtx = document.getElementById('dailyDistributionChart').getContext('2d');
    const dailyChart = new Chart(dailyCtx, {
        type: 'doughnut',
        data: {
            labels: [],
            datasets: [{
                label: 'Noise Distribution',
                data: [],
                backgroundColor: [
                    '#2ecc71', // Green
                    '#f1c40f', // Yellow
                    '#e74c3c'  // Red
                ],
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'top',
                    labels: { color: textColor }
                }
            }
        }
    });

    // Fetch Data from Backend
    function fetchAnalyticsData() {
        // Fetch Weekly Trend
        fetch('/api/noise/weekly-trend')
            .then(res => res.json())
            .then(data => {
                weeklyChart.data.labels = data.labels;
                weeklyChart.data.datasets[0].data = data.data;
                weeklyChart.update();
            })
            .catch(err => console.error('Error fetching weekly trend:', err));

        // Fetch Daily Distribution
        fetch('/api/noise/daily-distribution')
            .then(res => res.json())
            .then(data => {
                dailyChart.data.labels = data.labels;
                dailyChart.data.datasets[0].data = data.data;
                dailyChart.update();
            })
            .catch(err => console.error('Error fetching daily distribution:', err));

        // Fetch Sensor Health (Optional update)
        fetch('/api/noise/sensor-health')
            .then(res => res.json())
            .then(data => {
                // Update UI if elements exist (currently hardcoded in HTML, so we skip for now 
                // or we could add IDs to the HTML to update them dynamically)
                console.log('Sensor Health:', data);
            })
            .catch(err => console.error('Error fetching sensor health:', err));
    }

    // Initial Fetch
    fetchAnalyticsData();

    // Refresh every 30 seconds
    setInterval(fetchAnalyticsData, 30000);


});
