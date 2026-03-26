/**
 * Analytics Controller — analytics.js
 * Renders all analytics charts and KPIs using the AI Noise Engine.
 */

// ── Chart Defaults ────────────────────────────────────────
Chart.defaults.color        = '#475569';
Chart.defaults.borderColor  = 'rgba(255,255,255,0.06)';

// ── Trend Chart ───────────────────────────────────────────
const trendCtx = document.getElementById('trendChart').getContext('2d');
const trendChart = new Chart(trendCtx, {
    type: 'line',
    data: {
        labels: [],
        datasets: [
            {
                label: 'Noise Level (dB)',
                data: [],
                borderColor: '#3b82f6',
                borderWidth: 2,
                pointRadius: 2,
                tension: 0.4,
                fill: true,
                backgroundColor: (ctx) => {
                    const { chartArea, ctx: c } = ctx.chart;
                    if (!chartArea) return 'transparent';
                    const g = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
                    g.addColorStop(0, 'rgba(59,130,246,0.3)');
                    g.addColorStop(1, 'rgba(59,130,246,0.02)');
                    return g;
                },
            },
            {
                label: 'Predicted (dB)',
                data: [],
                borderColor: '#f59e0b',
                borderWidth: 1.5,
                borderDash: [5, 4],
                pointRadius: 0,
                tension: 0.4,
                fill: false,
            }
        ]
    },
    options: {
        responsive: true, animation: { duration: 300 },
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { labels: { color: '#94a3b8', boxWidth: 14, font: { size: 12 } } },
            tooltip: { backgroundColor:'rgba(13,20,33,0.95)', titleColor:'#f1f5f9', bodyColor:'#94a3b8', borderColor:'rgba(255,255,255,0.1)', borderWidth:1, cornerRadius:8 }
        },
        scales: {
            x: { ticks: { color: '#475569', maxTicksLimit: 12 }, grid: { color: 'rgba(255,255,255,0.04)' } },
            y: { min: 0, max: 110, ticks: { color: '#475569', callback: v => v + ' dB' }, grid: { color: 'rgba(255,255,255,0.04)' } }
        }
    }
});

// ── Distribution Doughnut ─────────────────────────────────
const distCtx = document.getElementById('distributionChart').getContext('2d');
const distData = { silent: 0, low: 0, moderate: 0, high: 0, vhigh: 0, critical: 0 };
const distChart = new Chart(distCtx, {
    type: 'doughnut',
    data: {
        labels: ['Silent', 'Low', 'Moderate', 'High', 'Very High', 'Critical'],
        datasets: [{
            data: [0, 0, 0, 0, 0, 0],
            backgroundColor: ['#0f766e','#10b981','#f59e0b','#ef4444','#dc2626','#7f1d1d'],
            borderColor: 'rgba(0,0,0,0)',
            hoverOffset: 8,
        }]
    },
    options: {
        cutout: '65%',
        responsive: true,
        plugins: {
            legend: { position: 'right', labels: { color: '#94a3b8', boxWidth: 12, padding: 14, font: { size: 11 } } },
            tooltip: { backgroundColor: 'rgba(13,20,33,0.95)', titleColor: '#f1f5f9', bodyColor: '#94a3b8', cornerRadius: 8 }
        }
    }
});

// ── Z-Score Chart ─────────────────────────────────────────
const zCtx = document.getElementById('zscoreChart').getContext('2d');
const zChart = new Chart(zCtx, {
    type: 'bar',
    data: {
        labels: [],
        datasets: [{
            label: 'Z-Score',
            data: [],
            backgroundColor: [],
            borderRadius: 4,
        }]
    },
    options: {
        responsive: true, animation: { duration: 300 },
        plugins: {
            legend: { display: false },
            tooltip: { backgroundColor: 'rgba(13,20,33,0.95)', titleColor: '#f1f5f9', bodyColor: '#94a3b8', cornerRadius: 8 },
            annotation: {}
        },
        scales: {
            x: { ticks: { color: '#475569', maxTicksLimit: 12 }, grid: { display: false } },
            y: { min: 0, ticks: { color: '#475569' }, grid: { color: 'rgba(255,255,255,0.04)' },
                 title: { display: true, text: 'Z-Score', color: '#475569', font: { size: 11 } }
            }
        }
    }
});

// ── KPI Counters ──────────────────────────────────────────
let anomalyCount = 0;
let highCount    = 0;
let confidences  = [];

// ── Main Update Function ──────────────────────────────────
function updateAnalytics(reading) {
    const hist = window.AIEngine.getHistory(50);
    const n    = hist.length;
    const labels = hist.map(h => h.timestamp.toLocaleTimeString());

    // Trend chart
    trendChart.data.labels                  = labels;
    trendChart.data.datasets[0].data        = hist.map(h => h.level);
    trendChart.data.datasets[1].data        = hist.map(h => h.predicted || null);
    trendChart.update();

    // Distribution
    const dmap = { 'Silent': 0, 'Low': 1, 'Moderate': 2, 'High': 3, 'Very High': 4, 'Critical': 5 };
    const counts = [0, 0, 0, 0, 0, 0];
    hist.forEach(h => { const i = dmap[h.classification.label]; if (i !== undefined) counts[i]++; });
    distChart.data.datasets[0].data = counts;
    distChart.update();

    // Z-Score
    const zLabels = hist.slice(-20).map(h => h.timestamp.toLocaleTimeString());
    const zData   = hist.slice(-20).map(h => h.anomaly.zScore);
    const zColors = zData.map(z => z > 3 ? '#ef4444' : z > 2 ? '#f59e0b' : '#3b82f6');
    zChart.data.labels                      = zLabels;
    zChart.data.datasets[0].data            = zData;
    zChart.data.datasets[0].backgroundColor = zColors;
    zChart.update();

    // KPIs
    if (reading.anomaly.isAnomaly) anomalyCount++;
    if (reading.classification.band >= 3) highCount++;
    confidences.push(reading.classification.confidence);
    if (confidences.length > 100) confidences.shift();
    const avgConf = confidences.reduce((a, b) => a + b, 0) / confidences.length;

    document.getElementById('kpi-readings').textContent   = window.AIEngine.readingCount;
    document.getElementById('kpi-anomalies').textContent  = anomalyCount;
    document.getElementById('kpi-high').textContent       = highCount;
    document.getElementById('kpi-conf').textContent       = (avgConf * 100).toFixed(0) + '%';

    // Accuracy bar (based on avg confidence as proxy)
    const acc = (avgConf * 100).toFixed(0);
    document.getElementById('accuracy-bar').style.width   = acc + '%';
    document.getElementById('accuracy-label').textContent  = acc + '%';

    // Readings Table
    const tbody = document.getElementById('readings-table-body');
    const rows  = hist.slice(-8).reverse();
    tbody.innerHTML = rows.map(h => {
        const cls   = h.classification.label;
        const band  = h.classification.band;
        const clsColor = band <= 1 ? '#10b981' : band === 2 ? '#f59e0b' : '#ef4444';
        const anomBadge = h.anomaly.isAnomaly
            ? `<span class="status-pill" style="background:rgba(245,158,11,0.2);color:#f59e0b;">⚠ Yes</span>`
            : `<span class="status-pill" style="background:rgba(16,185,129,0.15);color:#10b981;">✓ No</span>`;
        const trendArrow = h.trend.direction === 'rising' ? '↑' : h.trend.direction === 'falling' ? '↓' : '→';
        return `<tr>
            <td>${h.timestamp.toLocaleTimeString()}</td>
            <td style="font-weight:700;color:${clsColor}">${h.level.toFixed(1)} dB</td>
            <td><span class="status-pill" style="background:${clsColor}22;color:${clsColor};">${cls}</span></td>
            <td>${anomBadge}</td>
            <td style="color:${h.trend.direction==='rising'?'#ef4444':h.trend.direction==='falling'?'#10b981':'#94a3b8'}">${trendArrow} ${h.trend.direction}</td>
        </tr>`;
    }).join('');
}

// ── Connect AI Engine ─────────────────────────────────────
window.AIEngine.onReading(updateAnalytics);
window.AIEngine.start(2500);

document.getElementById('logoutBtn')?.addEventListener('click', () => {
    window.AIEngine.stop();
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    window.location.href = 'login.html';
});
