/**
 * Dashboard Controller — script.js
 * Wires the AI Noise Engine to all dashboard UI elements.
 */

// ── Chart Setup ──────────────────────────────────────────
const ctx = document.getElementById('noiseChart').getContext('2d');
const noiseChart = new Chart(ctx, {
    type: 'line',
    data: {
        labels: [],
        datasets: [{
            label: 'Noise Level (dB)',
            data: [],
            borderColor: '#3b82f6',
            borderWidth: 2.5,
            pointRadius: 3.5,
            pointBackgroundColor: '#3b82f6',
            pointBorderColor: 'rgba(59,130,246,0.4)',
            pointBorderWidth: 2,
            tension: 0.45,
            fill: true,
            backgroundColor: (context) => {
                const chart = context.chart;
                const { ctx: c, chartArea } = chart;
                if (!chartArea) return 'transparent';
                const gradient = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
                gradient.addColorStop(0, 'rgba(59,130,246,0.3)');
                gradient.addColorStop(0.6, 'rgba(59,130,246,0.06)');
                gradient.addColorStop(1, 'rgba(59,130,246,0.0)');
                return gradient;
            }
        }, {
            label: 'AI Prediction (dB)',
            data: [],
            borderColor: '#f59e0b',
            borderWidth: 1.8,
            borderDash: [6, 4],
            pointRadius: 0,
            tension: 0.45,
            fill: false,
        }]
    },
    options: {
        responsive: true,
        animation: { duration: 500, easing: 'easeInOutQuart' },
        interaction: { mode: 'index', intersect: false },
        plugins: {
            legend: {
                labels: { color: '#8faabf', font: { family: 'Inter', size: 12 }, boxWidth: 16, padding: 16 }
            },
            tooltip: {
                backgroundColor: 'rgba(6,12,24,0.95)',
                titleColor: '#f0f6ff',
                bodyColor: '#8faabf',
                borderColor: 'rgba(255,255,255,0.1)',
                borderWidth: 1,
                cornerRadius: 10,
                padding: 14,
            }
        },
        scales: {
            x: {
                ticks: { color: '#3d5470', font: { size: 11 }, maxTicksLimit: 8 },
                grid: { color: 'rgba(255,255,255,0.035)' }
            },
            y: {
                min: 20, max: 115,
                ticks: { color: '#3d5470', font: { size: 11 }, callback: v => v + ' dB' },
                grid: { color: 'rgba(255,255,255,0.035)' }
            }
        }
    }
});

// ── Gauge Ring Helper ─────────────────────────────────────
const CIRCUMFERENCE = 2 * Math.PI * 70; // r=70 in new SVG

function setGauge(level) {
    const pct    = Math.min(level / 110, 1);
    const offset = CIRCUMFERENCE * (1 - pct);
    const fill   = document.getElementById('gaugeFill');
    fill.style.strokeDashoffset = offset;

    if (level < 50) {
        fill.style.stroke = '#10b981';
        fill.style.filter = 'drop-shadow(0 0 8px rgba(16,185,129,0.7))';
    } else if (level < 70) {
        fill.style.stroke = '#f59e0b';
        fill.style.filter = 'drop-shadow(0 0 8px rgba(245,158,11,0.7))';
    } else {
        fill.style.stroke = '#ef4444';
        fill.style.filter = 'drop-shadow(0 0 8px rgba(239,68,68,0.8))';
    }
}

// ── Alert Feed ────────────────────────────────────────────
const alertFeed  = document.getElementById('alert-feed');
const alertLog   = [];
const MAX_ALERTS = 6;

const iconMap = {
    'CRITICAL ANOMALY': { cls:'red',    fa:'fa-radiation'           },
    'ANOMALY DETECTED': { cls:'yellow', fa:'fa-exclamation-triangle' },
    'CRITICAL NOISE':   { cls:'red',    fa:'fa-skull-crossbones'    },
    'HIGH NOISE ALERT': { cls:'red',    fa:'fa-volume-xmark'        },
    'RISING TREND':     { cls:'yellow', fa:'fa-arrow-trend-up'      },
    'MODERATE NOISE':   { cls:'yellow', fa:'fa-volume-low'          },
    'NORMAL LEVELS':    { cls:'green',  fa:'fa-circle-check'        },
    'MONITORING':       { cls:'blue',   fa:'fa-satellite-dish'      },
};

function pushAlert(reading) {
    const type = reading.insight.type;
    const meta = iconMap[type] || { cls: 'blue', fa: 'fa-info-circle' };
    const time = reading.timestamp.toLocaleTimeString();

    alertLog.unshift({ type, meta, rec: reading.insight.rec, time, level: reading.level });
    if (alertLog.length > MAX_ALERTS) alertLog.pop();

    alertFeed.innerHTML = alertLog.map((a, i) => `
        <div class="alert-item" style="animation-delay:${i * 0.05}s">
            <div class="alert-icon ${a.meta.cls}"><i class="fas ${a.meta.fa}"></i></div>
            <div class="alert-text">
                <strong>${a.type}</strong>
                <p>${a.rec}</p>
                <div class="alert-time">${a.time} · ${a.level} dB</div>
            </div>
        </div>
    `).join('');
}

// ── Session Counters ──────────────────────────────────────
let anomalyCount = 0;
const startTime  = Date.now();

function updateSidebarStats(reading) {
    if (reading.anomaly.isAnomaly) anomalyCount++;
    const readingsEl = document.getElementById('sidebar-readings');
    const anomaliesEl = document.getElementById('sidebar-anomalies');
    const uptimeEl   = document.getElementById('sidebar-uptime');
    if (readingsEl) readingsEl.textContent = reading.id;
    if (anomaliesEl) anomaliesEl.textContent = anomalyCount;
    if (uptimeEl) {
        const secs = Math.floor((Date.now() - startTime) / 1000);
        const m = String(Math.floor(secs / 60)).padStart(2, '0');
        const s = String(secs % 60).padStart(2, '0');
        uptimeEl.textContent = `${m}:${s}`;
    }
}

// ── Dashboard Updater ─────────────────────────────────────
function updateDashboard(reading) {
    const { level, classification, anomaly, trend, predicted, insight, pollutionIndex, timeContext } = reading;

    // Gauge
    setGauge(level);
    document.getElementById('current-db').textContent = level.toFixed(1);
    document.getElementById('ai-confidence-label').textContent =
        `AI Confidence: ${(classification.confidence * 100).toFixed(0)}%`;

    // Status label
    const statusEl = document.getElementById('current-status');
    statusEl.textContent = classification.label.toUpperCase();
    statusEl.className = 'noise-status-label';
    const band = classification.band;
    if (band <= 1) statusEl.classList.add('low');
    else if (band === 2) statusEl.classList.add('medium');
    else statusEl.classList.add('high');

    // Card glow on high
    const card = document.getElementById('levelCard');
    card.className = 'card level-card';
    if (band >= 3) card.classList.add('high-alert-glow');

    // Gauge DB color
    const dbEl = document.getElementById('current-db');
    if (band <= 1) dbEl.style.background = 'linear-gradient(135deg, #10b981, #34d399)';
    else if (band === 2) dbEl.style.background = 'linear-gradient(135deg, #f59e0b, #fbbf24)';
    else dbEl.style.background = 'linear-gradient(135deg, #ef4444, #f87171)';
    dbEl.style.webkitBackgroundClip = 'text';
    dbEl.style.backgroundClip = 'text';
    dbEl.style.webkitTextFillColor = 'transparent';

    // Confidence bars
    const conf = classification.confidence;
    let pLow = 0, pMed = 0, pHigh = 0;
    if (band <= 1)     { pLow = conf; pMed = (1-conf)*0.6; pHigh = (1-conf)*0.4; }
    else if (band===2) { pMed = conf; pLow = (1-conf)*0.5; pHigh = (1-conf)*0.5; }
    else               { pHigh = conf; pMed = (1-conf)*0.6; pLow = (1-conf)*0.4; }

    const fmt = v => `${(v*100).toFixed(0)}%`;
    document.getElementById('conf-low').textContent  = fmt(pLow);
    document.getElementById('conf-med').textContent  = fmt(pMed);
    document.getElementById('conf-high').textContent = fmt(pHigh);
    document.getElementById('bar-low').style.width   = fmt(pLow);
    document.getElementById('bar-med').style.width   = fmt(pMed);
    document.getElementById('bar-high').style.width  = fmt(pHigh);

    // Anomaly
    const anomIcon = document.getElementById('anomaly-icon');
    const anomText = document.getElementById('anomaly-text');
    const zscoreEl = document.getElementById('zscore-val');
    const sevEl    = document.getElementById('anomaly-severity');
    zscoreEl.textContent = anomaly.zScore.toFixed(3);
    if (anomaly.isAnomaly) {
        anomIcon.textContent = '⚠️';
        anomText.textContent = `Anomaly detected (${anomaly.severity})`;
        anomText.style.color = '#f59e0b';
        sevEl.textContent    = anomaly.severity;
        sevEl.style.color    = '#f59e0b';
    } else {
        anomIcon.textContent = '✅';
        anomText.textContent = 'No anomaly detected';
        anomText.style.color = 'var(--text-secondary)';
        sevEl.textContent    = 'none';
        sevEl.style.color    = 'var(--text-muted)';
    }

    // Trend
    const slopeEl  = document.getElementById('trend-slope');
    const trendTag = document.getElementById('trend-tag');
    slopeEl.textContent = (trend.slope >= 0 ? '+' : '') + trend.slope.toFixed(2);
    trendTag.className = 'metric-tag';
    if (trend.direction === 'rising') {
        trendTag.classList.add('up');
        trendTag.innerHTML = '<i class="fas fa-arrow-trend-up"></i> Rising';
    } else if (trend.direction === 'falling') {
        trendTag.classList.add('down');
        trendTag.innerHTML = '<i class="fas fa-arrow-trend-down"></i> Falling';
    } else {
        trendTag.classList.add('stable');
        trendTag.innerHTML = '<i class="fas fa-minus"></i> Stable';
    }

    // Prediction
    document.getElementById('predicted-val').textContent =
        predicted !== null ? `${predicted} dB` : '— dB';

    // Time context
    const tcLabel = document.getElementById('time-ctx-label');
    const tcInline = document.getElementById('time-context-inline');
    if (tcLabel) tcLabel.textContent = timeContext.label;
    if (tcInline) tcInline.textContent = timeContext.label;

    // Chart update
    const hist = window.AIEngine.getHistory(20);
    noiseChart.data.labels = hist.map(h => h.timestamp.toLocaleTimeString());
    noiseChart.data.datasets[0].data = hist.map(h => h.level);
    noiseChart.data.datasets[1].data = hist.map(h => h.predicted || null);
    noiseChart.update('none');

    // Alerts
    pushAlert(reading);

    // Stats chips
    const stats = window.AIEngine.getStats();
    if (stats) {
        document.getElementById('stat-avg').textContent = stats.avg + ' dB';
        document.getElementById('stat-max').textContent = stats.max.toFixed(1) + ' dB';
        document.getElementById('stat-min').textContent = stats.min.toFixed(1) + ' dB';
        document.getElementById('stat-pi').textContent  = pollutionIndex + ' / 100';
    }

    // Sidebar stats
    updateSidebarStats(reading);
}

// ── Zone Selector ─────────────────────────────────────────
const zoneSelect = document.getElementById('zone-select');
if (zoneSelect) {
    zoneSelect.addEventListener('change', () => {
        const selected = zoneSelect.value;
        window.AIEngine.setLocation(selected);
        // Flash status to indicate zone change
        const status = document.getElementById('connection-status');
        if (status) {
            status.innerHTML = '<i class="fas fa-circle" style="font-size:0.5rem;"></i> Switching…';
            status.style.color = 'var(--accent-yellow)';
            setTimeout(() => {
                status.innerHTML = '<i class="fas fa-circle" style="font-size:0.5rem;"></i> AI Active';
                status.style.color = '';
            }, 1200);
        }
    });
}

// ── Start AI Engine ───────────────────────────────────────
window.AIEngine.onReading(updateDashboard);
window.AIEngine.start(2500);

// ── Logout ────────────────────────────────────────────────
document.getElementById('logoutBtn')?.addEventListener('click', () => {
    window.AIEngine.stop();
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    window.location.href = 'login.html';
});
