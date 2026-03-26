/**
 * map.js — AI Zone Map using Leaflet.js
 * Free, open-source maps — no API key required.
 * Displays AI-monitored noise zones across India with live noise simulation.
 */

// ── AI Zone Data ─────────────────────────────────────────
const zoneData = [
    { id: 'AIZ-001', name: 'Delhi Urban Zone',        city: 'New Delhi',  state: 'Delhi',         lat: 28.6139, lng: 77.2090, baseNoise: 72, zoneType: 'Urban'       },
    { id: 'AIZ-002', name: 'Mumbai Coastal Zone',     city: 'Mumbai',     state: 'Maharashtra',   lat: 19.0760, lng: 72.8777, baseNoise: 78, zoneType: 'Coastal'     },
    { id: 'AIZ-003', name: 'Chennai Marina Zone',     city: 'Chennai',    state: 'Tamil Nadu',    lat: 13.0827, lng: 80.2707, baseNoise: 65, zoneType: 'Residential' },
    { id: 'AIZ-004', name: 'Kolkata Howrah Zone',     city: 'Kolkata',    state: 'West Bengal',   lat: 22.5726, lng: 88.3639, baseNoise: 70, zoneType: 'Urban'       },
    { id: 'AIZ-005', name: 'Bengaluru Tech Zone',     city: 'Bengaluru',  state: 'Karnataka',     lat: 12.9716, lng: 77.5946, baseNoise: 68, zoneType: 'Urban'       },
    { id: 'AIZ-006', name: 'Hyderabad HITEC Zone',    city: 'Hyderabad',  state: 'Telangana',     lat: 17.3850, lng: 78.4867, baseNoise: 66, zoneType: 'Urban'       },
    { id: 'AIZ-007', name: 'Ahmedabad Industrial',    city: 'Ahmedabad',  state: 'Gujarat',       lat: 23.0225, lng: 72.5714, baseNoise: 80, zoneType: 'Industrial'  },
    { id: 'AIZ-008', name: 'Pune Residential Zone',  city: 'Pune',       state: 'Maharashtra',   lat: 18.5204, lng: 73.8567, baseNoise: 58, zoneType: 'Residential' },
    { id: 'AIZ-009', name: 'Jaipur Heritage Zone',   city: 'Jaipur',     state: 'Rajasthan',     lat: 26.9124, lng: 75.7873, baseNoise: 60, zoneType: 'Urban'       },
    { id: 'AIZ-010', name: 'Lucknow Central Zone',   city: 'Lucknow',    state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462, baseNoise: 67, zoneType: 'Urban'       },
];

// Track live noise levels and markers
const liveNoise  = {};
const markerRefs = {};
let leafletMap   = null;

// ── Noise level → colour ──────────────────────────────────
function noiseColor(db) {
    if (db < 50) return '#10b981'; // green
    if (db < 65) return '#3b82f6'; // blue
    if (db < 75) return '#f59e0b'; // yellow
    if (db < 85) return '#f97316'; // orange
    return '#ef4444';              // red
}

function noiseStatus(db) {
    if (db < 50) return 'Low';
    if (db < 65) return 'Moderate';
    if (db < 75) return 'High';
    if (db < 85) return 'Very High';
    return 'Critical';
}

// ── Simulate live noise for each zone ────────────────────
function simulateLiveNoise() {
    const hour = new Date().getHours();
    const isRush = (hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 20);
    const factor = isRush ? 1.15 : (hour >= 0 && hour < 5) ? 0.65 : 1.0;

    zoneData.forEach(zone => {
        const prev = liveNoise[zone.id] || zone.baseNoise;
        const noise = (Math.random() - 0.5) * 8;
        const raw   = zone.baseNoise * factor + noise;
        // Smooth with previous value
        liveNoise[zone.id] = Math.round(Math.max(20, Math.min(108, raw * 0.7 + prev * 0.3)) * 10) / 10;
    });
}

// ── Custom Leaflet SVG marker ─────────────────────────────
function makeIcon(color) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="30" height="42" viewBox="0 0 30 42">
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="blur"/>
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        <ellipse cx="15" cy="40" rx="8" ry="3" fill="rgba(0,0,0,0.25)"/>
        <path d="M15 2 C8 2 3 7.5 3 14.5 C3 24 15 38 15 38 C15 38 27 24 27 14.5 C27 7.5 22 2 15 2Z"
              fill="${color}" filter="url(#glow)" stroke="rgba(255,255,255,0.7)" stroke-width="1.5"/>
        <circle cx="15" cy="14" r="5" fill="rgba(255,255,255,0.9)"/>
      </svg>`;
    return L.divIcon({
        html: svg,
        className: '',
        iconSize: [30, 42],
        iconAnchor: [15, 42],
        popupAnchor: [0, -40],
    });
}

// ── Build popup HTML ──────────────────────────────────────
function buildPopup(zone, db) {
    const color  = noiseColor(db);
    const status = noiseStatus(db);
    const barPct = Math.round((db / 110) * 100);

    return `
    <div style="font-family:'Inter',sans-serif;min-width:220px;padding:4px;">
      <div style="font-weight:800;font-size:1rem;color:#f0f6ff;margin-bottom:8px;display:flex;align-items:center;gap:8px;">
        <span style="color:${color};font-size:1.2em;">●</span> ${zone.name}
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px;">
        <div>
          <div style="font-size:0.7rem;color:#8faabf;text-transform:uppercase;letter-spacing:0.08em;">Zone ID</div>
          <div style="font-size:0.82rem;color:#06b6d4;font-weight:700;">${zone.id}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:0.7rem;color:#8faabf;text-transform:uppercase;letter-spacing:0.08em;">Type</div>
          <div style="font-size:0.82rem;color:#f0f6ff;font-weight:600;">${zone.zoneType}</div>
        </div>
      </div>
      <div style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:10px;margin-bottom:10px;">
        <div style="font-size:0.7rem;color:#8faabf;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:6px;">🔊 Live AI Noise Level</div>
        <div style="font-size:1.8rem;font-weight:900;color:${color};line-height:1;">${db} <span style="font-size:0.9rem;font-weight:400;">dB</span></div>
        <div style="background:rgba(255,255,255,0.08);border-radius:4px;height:6px;margin-top:8px;overflow:hidden;">
          <div style="width:${barPct}%;height:100%;background:${color};border-radius:4px;transition:width 0.4s;"></div>
        </div>
        <div style="font-size:0.75rem;color:${color};font-weight:700;margin-top:5px;">${status}</div>
      </div>
      <div style="display:flex;gap:8px;font-size:0.78rem;color:#8faabf;">
        <div><i style="color:#3b82f6;margin-right:4px;" class="fas fa-location-dot"></i>${zone.city}, ${zone.state}</div>
      </div>
    </div>`;
}

// ── Initialize Leaflet map ────────────────────────────────
function initLeafletMap() {
    // First simulate noise
    simulateLiveNoise();

    // Create map centered on India
    leafletMap = L.map('map', {
        center: [22.5, 80.0],
        zoom: 5,
        zoomControl: true,
        attributionControl: true,
    });

    // Dark tile layer (CartoDB Dark Matter — free, no key)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · © <a href="https://carto.com/">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19
    }).addTo(leafletMap);

    // Place markers
    zoneData.forEach(zone => {
        const db    = liveNoise[zone.id];
        const color = noiseColor(db);
        const icon  = makeIcon(color);

        const marker = L.marker([zone.lat, zone.lng], { icon })
            .addTo(leafletMap)
            .bindPopup(buildPopup(zone, db), {
                maxWidth: 260,
                className: 'ai-zone-popup'
            });

        markerRefs[zone.id] = marker;
    });

    // Build table
    buildTable();

    // Update noise levels and markers every 3 seconds
    setInterval(() => {
        simulateLiveNoise();
        updateMarkers();
        updateTable();
    }, 3000);
}

// ── Update marker icons on noise change ──────────────────
function updateMarkers() {
    zoneData.forEach(zone => {
        const db     = liveNoise[zone.id];
        const color  = noiseColor(db);
        const marker = markerRefs[zone.id];
        if (!marker) return;

        marker.setIcon(makeIcon(color));

        // If popup is open, refresh its content
        if (marker.isPopupOpen()) {
            marker.setPopupContent(buildPopup(zone, db));
        }
    });
}

// ── Build zone registry table ─────────────────────────────
function buildTable() {
    const tbody = document.getElementById('sensorTableBody');
    if (!tbody) return;

    tbody.innerHTML = zoneData.map((zone, i) => {
        const db     = liveNoise[zone.id];
        const color  = noiseColor(db);
        const status = noiseStatus(db);
        let badgeCls = 'badge-green';
        if (status === 'Moderate')  badgeCls = 'badge-blue';
        if (status === 'High')      badgeCls = 'badge-yellow';
        if (status === 'Very High') badgeCls = 'badge-yellow';
        if (status === 'Critical')  badgeCls = 'badge-red';

        return `
        <tr id="row-${zone.id}">
            <td style="color:var(--text-muted);">${i + 1}</td>
            <td>
                <div style="font-weight:600;color:var(--text-primary);">${zone.name}</div>
                <div style="font-size:0.72rem;color:var(--accent-cyan);margin-top:2px;">${zone.id} · ${zone.zoneType}</div>
            </td>
            <td>${zone.city}</td>
            <td>${zone.state}</td>
            <td>
                <span style="font-size:1rem;font-weight:800;color:${color};" id="db-${zone.id}">${db} dB</span>
            </td>
            <td><span class="badge ${badgeCls}" id="badge-${zone.id}">${status}</span></td>
        </tr>`;
    }).join('');

    // Update active count
    const activeEl = document.getElementById('activeCount');
    if (activeEl) activeEl.textContent = zoneData.length;
}

// ── Update just the dB values in the table (live) ────────
function updateTable() {
    zoneData.forEach(zone => {
        const db     = liveNoise[zone.id];
        const color  = noiseColor(db);
        const status = noiseStatus(db);

        const dbEl    = document.getElementById(`db-${zone.id}`);
        const badgeEl = document.getElementById(`badge-${zone.id}`);

        if (dbEl) {
            dbEl.textContent = db + ' dB';
            dbEl.style.color = color;
        }

        if (badgeEl) {
            badgeEl.textContent = status;
            badgeEl.className   = 'badge ';
            if (status === 'Low')       badgeEl.className += 'badge-green';
            else if (status === 'Moderate')  badgeEl.className += 'badge-blue';
            else if (status === 'High' || status === 'Very High') badgeEl.className += 'badge-yellow';
            else                        badgeEl.className += 'badge-red';
        }
    });
}

// ── Add popup dark style ──────────────────────────────────
const popupStyle = document.createElement('style');
popupStyle.textContent = `
  .ai-zone-popup .leaflet-popup-content-wrapper {
    background: rgba(6,12,24,0.97);
    border: 1px solid rgba(59,130,246,0.25);
    border-radius: 14px;
    box-shadow: 0 8px 40px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.05);
    color: #f0f6ff;
  }
  .ai-zone-popup .leaflet-popup-tip {
    background: rgba(6,12,24,0.97);
  }
  .ai-zone-popup .leaflet-popup-close-button {
    color: #8faabf !important;
    font-size: 1.2rem !important;
    padding: 6px 10px !important;
  }
  .ai-zone-popup .leaflet-popup-close-button:hover { color: #f0f6ff !important; }
  .leaflet-control-attribution { display: none; }
`;
document.head.appendChild(popupStyle);

// ── Boot ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    initLeafletMap();

    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('token');
            window.location.href = 'login.html';
        });
    }
});
