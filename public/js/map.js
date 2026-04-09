// Mapbox token loaded from server config
let mapboxTokenLoaded = false;
async function loadMapboxToken() {
    if (mapboxTokenLoaded) return;
    try {
        const res = await fetch('/api/config');
        const config = await res.json();
        mapboxgl.accessToken = config.mapboxToken;
        mapboxTokenLoaded = true;
    } catch (e) {
        console.error('Failed to load Mapbox token', e);
    }
}

let map;
let startMarker = null;
let endMarker = null;

async function initMap() {
    await loadMapboxToken();

    map = new mapboxgl.Map({
        container: 'map',
        style: 'mapbox://styles/mapbox/dark-v11', // Sleek dark mode
        center: [-122.4194, 37.7749], // Default San Francisco
        zoom: 12
    });

    // Add navigation controls (zoom in/out)
    map.addControl(new mapboxgl.NavigationControl(), 'top-right');

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(pos => {
            map.flyTo({ center: [pos.coords.longitude, pos.coords.latitude], zoom: 13 });
        });
    }

    map.on('click', onMapClick);
}

async function onMapClick(e) {
    const lngLat = e.lngLat;

    if (!startMarker) {
        startMarker = new mapboxgl.Marker({ color: '#2D6A4F' }) // Forest green for start
            .setLngLat([lngLat.lng, lngLat.lat])
            .setPopup(new mapboxgl.Popup({ offset: 25 }).setHTML("<strong>Starting Point</strong>"))
            .addTo(map)
            .togglePopup();
            
        document.getElementById('source').value = "Locating...";
        const locName = await reverseGeocodeMapbox(lngLat.lng, lngLat.lat);
        document.getElementById('source').value = locName;

        document.getElementById('map-instructions').innerHTML = '<i class="fa-solid fa-flag-checkered" style="font-size: 1.5rem; color: var(--success)"></i><p><strong>Step 2:</strong> Click on the map to set your <strong>Destination</strong>.</p>';
    }
    else if (!endMarker) {
        endMarker = new mapboxgl.Marker({ color: '#EF4444' }) // Red for destination
            .setLngLat([lngLat.lng, lngLat.lat])
            .setPopup(new mapboxgl.Popup({ offset: 25 }).setHTML("<strong>Destination</strong>"))
            .addTo(map)
            .togglePopup();

        document.getElementById('destination').value = "Locating...";
        const locName = await reverseGeocodeMapbox(lngLat.lng, lngLat.lat);
        document.getElementById('destination').value = locName;

        document.getElementById('map-instructions').innerHTML = '<i class="fa-solid fa-calculator" style="font-size: 1.5rem; color: var(--primary)"></i><p><strong>Step 3:</strong> Calculating Mapbox route distance...</p>';

        await getMapboxRoute(startMarker.getLngLat(), endMarker.getLngLat());
    }
}

async function getMapboxRoute(start, end) {
    try {
        // We can check transport mode from the form and alter the mapbox profile
        const modeSelect = document.getElementById('mode').value;
        let profile = 'driving';
        if (modeSelect === 'Walking') profile = 'walking';
        else if (modeSelect === 'Bicycle') profile = 'cycling';

        const url = `https://api.mapbox.com/directions/v5/mapbox/${profile}/${start.lng},${start.lat};${end.lng},${end.lat}?geometries=geojson&access_token=${mapboxgl.accessToken}`;
        
        const res = await fetch(url);
        const data = await res.json();

        if (data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            const distanceKm = route.distance / 1000;
            document.getElementById('distance').value = distanceKm.toFixed(2);

            // Draw route line on map
            if (map.getSource('route')) {
                map.getSource('route').setData(route.geometry);
            } else {
                map.addSource('route', {
                    'type': 'geojson',
                    'data': route.geometry
                });
                map.addLayer({
                    'id': 'route',
                    'type': 'line',
                    'source': 'route',
                    'layout': {
                        'line-join': 'round',
                        'line-cap': 'round'
                    },
                    'paint': {
                        'line-color': '#D4A373',
                        'line-width': 5,
                        'line-opacity': 0.8
                    }
                });
            }

            // Fit map to route bounds
            const coordinates = route.geometry.coordinates;
            const bounds = new mapboxgl.LngLatBounds(coordinates[0], coordinates[0]);
            for (const coord of coordinates) {
                bounds.extend(coord);
            }
            map.fitBounds(bounds, { padding: 50 });

            document.getElementById('map-instructions').innerHTML = '<i class="fa-solid fa-check-circle" style="font-size: 1.5rem; color: var(--success)"></i><p><strong>Done!</strong> Distance calculated successfully via Mapbox. You may save the commute.</p>';
        } else {
            alert("No valid route found.");
            fallbackDirectDistance(start, end);
        }
    } catch (e) {
        console.error("Mapbox Routing Error", e);
        fallbackDirectDistance(start, end);
    }
}

function fallbackDirectDistance(start, end) {
    // Haversine formula distance (straight line)
    // Mapbox LngLat object has a distanceTo method but it returns meters
    const distanceKm = start.distanceTo(end) / 1000;
    document.getElementById('distance').value = distanceKm.toFixed(2);
    document.getElementById('map-instructions').innerHTML = '<i class="fa-solid fa-triangle-exclamation" style="font-size: 1.5rem; color: var(--text-muted)"></i><p><strong>Warning:</strong> Used straight-line distance instead of road route.</p>';
}

function resetMap() {
    if (startMarker) startMarker.remove();
    if (endMarker) endMarker.remove();
    
    if (map.getLayer('route')) {
        map.removeLayer('route');
    }
    if (map.getSource('route')) {
        map.removeSource('route');
    }

    startMarker = null;
    endMarker = null;

    document.getElementById('source').value = '';
    document.getElementById('destination').value = '';
    document.getElementById('distance').value = '';

    document.getElementById('map-instructions').innerHTML = '<i class="fa-solid fa-map-pin" style="font-size: 1.5rem; color: var(--secondary)"></i><p><strong>Step 1:</strong> Click on the map to set your <strong>Starting Point</strong>.</p>';
}

async function reverseGeocodeMapbox(lng, lat) {
    try {
        const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${mapboxgl.accessToken}`;
        const res = await fetch(url);
        const data = await res.json();

        if (data.features && data.features.length > 0) {
            // Usually the first feature is the most granular address
            return data.features[0].place_name;
        }
    } catch (error) {
        console.warn("Mapbox Reverse geocoding failed", error);
    }
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

async function submitCommute(e) {
    e.preventDefault();

    const body = {
        date: document.getElementById('date').value,
        transport_mode: document.getElementById('mode').value,
        distance: document.getElementById('distance').value,
        source: document.getElementById('source').value,
        destination: document.getElementById('destination').value
    };

    try {
        const res = await fetch('/api/commutes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (res.ok) {
            window.location.href = 'dashboard.html';
        } else {
            const data = await res.json();
            alert("Error: " + data.error);
        }
    } catch (e) {
        alert("Network error.");
    }
}
