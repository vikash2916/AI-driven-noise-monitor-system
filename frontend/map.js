// ============================================================
// AI Noise Monitor — Hardware Map
// Displays sensor fixing points across India using Google Maps
// ============================================================

// --- Sensor Data ---
const sensorLocations = [
    {
        id: 'SNS-001',
        name: 'Delhi Central Sensor',
        city: 'New Delhi',
        state: 'Delhi',
        lat: 28.6139,
        lng: 77.2090,
        status: 'Active',
        noiseLevel: '72 dB',
        installedOn: '2024-06-01'
    },
    {
        id: 'SNS-002',
        name: 'Mumbai Harbour Sensor',
        city: 'Mumbai',
        state: 'Maharashtra',
        lat: 19.0760,
        lng: 72.8777,
        status: 'Active',
        noiseLevel: '78 dB',
        installedOn: '2024-06-15'
    },
    {
        id: 'SNS-003',
        name: 'Chennai Marina Sensor',
        city: 'Chennai',
        state: 'Tamil Nadu',
        lat: 13.0827,
        lng: 80.2707,
        status: 'Active',
        noiseLevel: '65 dB',
        installedOn: '2024-07-01'
    },
    {
        id: 'SNS-004',
        name: 'Kolkata Howrah Sensor',
        city: 'Kolkata',
        state: 'West Bengal',
        lat: 22.5726,
        lng: 88.3639,
        status: 'Active',
        noiseLevel: '70 dB',
        installedOn: '2024-07-10'
    },
    {
        id: 'SNS-005',
        name: 'Bengaluru Tech Sensor',
        city: 'Bengaluru',
        state: 'Karnataka',
        lat: 12.9716,
        lng: 77.5946,
        status: 'Active',
        noiseLevel: '68 dB',
        installedOn: '2024-07-20'
    },
    {
        id: 'SNS-006',
        name: 'Hyderabad HITEC Sensor',
        city: 'Hyderabad',
        state: 'Telangana',
        lat: 17.3850,
        lng: 78.4867,
        status: 'Active',
        noiseLevel: '66 dB',
        installedOn: '2024-08-01'
    },
    {
        id: 'SNS-007',
        name: 'Ahmedabad Sabarmati Sensor',
        city: 'Ahmedabad',
        state: 'Gujarat',
        lat: 23.0225,
        lng: 72.5714,
        status: 'Active',
        noiseLevel: '63 dB',
        installedOn: '2024-08-10'
    },
    {
        id: 'SNS-008',
        name: 'Pune Shivajinagar Sensor',
        city: 'Pune',
        state: 'Maharashtra',
        lat: 18.5204,
        lng: 73.8567,
        status: 'Maintenance',
        noiseLevel: '--',
        installedOn: '2024-08-20'
    },
    {
        id: 'SNS-009',
        name: 'Jaipur Pink City Sensor',
        city: 'Jaipur',
        state: 'Rajasthan',
        lat: 26.9124,
        lng: 75.7873,
        status: 'Active',
        noiseLevel: '60 dB',
        installedOn: '2024-09-01'
    },
    {
        id: 'SNS-010',
        name: 'Lucknow Hazratganj Sensor',
        city: 'Lucknow',
        state: 'Uttar Pradesh',
        lat: 26.8467,
        lng: 80.9462,
        status: 'Active',
        noiseLevel: '67 dB',
        installedOn: '2024-09-15'
    }
];

// --- Status colour mapping ---
const STATUS_COLORS = {
    'Active': '#27ae60',
    'Maintenance': '#f39c12',
    'Offline': '#e74c3c'
};

// --- Map initialisation (called by Google Maps API) ---
function initMap() {
    const indiaCenter = { lat: 22.5, lng: 80.5 };



    const mapOptions = {
        center: indiaCenter,
        zoom: 5,
        mapTypeId: 'roadmap',
        styles: [],
        mapTypeControl: true,
        fullscreenControl: true,
        streetViewControl: false,
        zoomControlOptions: {
            position: google.maps.ControlPosition.RIGHT_CENTER
        }
    };

    const map = new google.maps.Map(document.getElementById('map'), mapOptions);

    // Store reference globally so dark mode toggle can update it
    window._noiseMap = map;

    // Place markers
    sensorLocations.forEach((sensor, index) => {
        placeMarker(map, sensor, index);
    });

    // Populate sensor table
    buildSensorTable();
}

// --- Place an individual marker with InfoWindow ---
function placeMarker(map, sensor, index) {
    const color = STATUS_COLORS[sensor.status] || '#95a5a6';

    // Custom SVG pin
    const svgMarker = {
        path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
        fillColor: color,
        fillOpacity: 1,
        strokeWeight: 1.5,
        strokeColor: '#fff',
        rotation: 0,
        scale: 1.8,
        anchor: new google.maps.Point(12, 22)
    };

    const marker = new google.maps.Marker({
        position: { lat: sensor.lat, lng: sensor.lng },
        map: map,
        title: sensor.name,
        icon: svgMarker,
        animation: google.maps.Animation.DROP
    });

    // Stagger drop animations
    setTimeout(() => {
        marker.setAnimation(null);
    }, 1400 + index * 120);

    // InfoWindow content
    const statusBadge = `<span style="
        display:inline-block; padding:2px 8px; border-radius:12px;
        background:${color}; color:#fff; font-size:0.8em; font-weight:600;">
        ${sensor.status}
    </span>`;

    const infoContent = `
        <div style="font-family:'Segoe UI',sans-serif; min-width:200px; padding:4px;">
            <div style="font-size:1em; font-weight:700; color:#2c3e50; margin-bottom:6px;">
                <i style="color:${color};">&#9679;</i> ${sensor.name}
            </div>
            <table style="border-collapse:collapse; width:100%; font-size:0.88em;">
                <tr><td style="color:#888;padding:2px 6px 2px 0;">ID</td>
                    <td><strong>${sensor.id}</strong></td></tr>
                <tr><td style="color:#888;padding:2px 6px 2px 0;">City</td>
                    <td>${sensor.city}, ${sensor.state}</td></tr>
                <tr><td style="color:#888;padding:2px 6px 2px 0;">Noise</td>
                    <td><strong>${sensor.noiseLevel}</strong></td></tr>
                <tr><td style="color:#888;padding:2px 6px 2px 0;">Installed</td>
                    <td>${sensor.installedOn}</td></tr>
                <tr><td style="color:#888;padding:2px 6px 2px 0;">Status</td>
                    <td>${statusBadge}</td></tr>
            </table>
        </div>`;

    const infoWindow = new google.maps.InfoWindow({ content: infoContent });

    marker.addListener('click', () => {
        // Close any other open info windows
        if (window._openInfoWindow) window._openInfoWindow.close();
        infoWindow.open(map, marker);
        window._openInfoWindow = infoWindow;
    });
}

// --- Build sensor registry table ---
function buildSensorTable() {
    const tbody = document.getElementById('sensorTableBody');
    if (!tbody) return;

    const rows = sensorLocations.map((sensor, i) => {
        const color = STATUS_COLORS[sensor.status] || '#95a5a6';
        return `
            <tr>
                <td>${i + 1}</td>
                <td><strong>${sensor.name}</strong><br>
                    <small style="color:#888;">${sensor.id}</small></td>
                <td>${sensor.city}</td>
                <td>${sensor.state}</td>
                <td style="font-size:0.82em; color:#888;">${sensor.lat.toFixed(4)}, ${sensor.lng.toFixed(4)}</td>
                <td>
                    <span class="status-pill" style="background:${color};">
                        ${sensor.status}
                    </span>
                </td>
            </tr>`;
    }).join('');

    tbody.innerHTML = rows;
}



// --- Sidebar interactions ---
document.addEventListener('DOMContentLoaded', () => {
    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('token');
            window.location.href = 'login.html';
        });
    }


});
