let tripMap = null;
let tripStartMarker = null;
let tripEndMarker = null;

// Emission Factors (kg CO2 per km)
const EMISSION_FACTORS = {
    car: 0.19,
    bus: 0.08
};

async function initTripPlanner() {
    // Show map container
    const mapDiv = document.getElementById('dashboardMap');
    mapDiv.style.display = 'block';

    const plannerStats = document.getElementById('plannerStats');
    plannerStats.style.display = 'flex';
    
    // Fetch Mapbox token from server if we haven't already
    let token = '';
    try {
        const res = await fetch('/api/config');
        const config = await res.json();
        token = config.mapboxToken;
        mapboxgl.accessToken = token;
    } catch (e) {
        console.error('Failed to load Mapbox token for Trip Planner', e);
        return;
    }

    if (!tripMap) {
        tripMap = new mapboxgl.Map({
            container: 'dashboardMap',
            style: 'mapbox://styles/mapbox/light-v11', // Light theme mapping
            center: [72.8777, 19.0760], // Default to Mumbai
            zoom: 11
        });

        tripMap.addControl(new mapboxgl.NavigationControl(), 'top-right');

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(pos => {
                tripMap.flyTo({ center: [pos.coords.longitude, pos.coords.latitude], zoom: 13 });
            });
        }

        // Add instructions to map overlay or handle clicks
        tripMap.on('click', onTripMapClick);
    }
}

async function onTripMapClick(e) {
    const lngLat = e.lngLat;

    if (!tripStartMarker) {
        tripStartMarker = new mapboxgl.Marker({ color: '#386641' }) // Theme Primary
            .setLngLat([lngLat.lng, lngLat.lat])
            .setPopup(new mapboxgl.Popup({ offset: 25 }).setHTML("<strong>Start</strong><br>Click anywhere for destination"))
            .addTo(tripMap)
            .togglePopup();
            
        resetStats();
    }
    else if (!tripEndMarker) {
        tripEndMarker = new mapboxgl.Marker({ color: '#bc4749' }) // Theme Red
            .setLngLat([lngLat.lng, lngLat.lat])
            .setPopup(new mapboxgl.Popup({ offset: 25 }).setHTML("<strong>Destination</strong>"))
            .addTo(tripMap)
            .togglePopup();

        await getTripRoute(tripStartMarker.getLngLat(), tripEndMarker.getLngLat());
    } else {
        // Reset and start over
        tripStartMarker.remove();
        tripEndMarker.remove();
        tripStartMarker = null;
        tripEndMarker = null;
        if (tripMap.getLayer('route')) tripMap.removeLayer('route');
        if (tripMap.getSource('route')) tripMap.removeSource('route');
        
        resetStats();
        
        // Re-trigger click logic as new start point
        onTripMapClick(e);
    }
}

function resetStats() {
    document.getElementById('carEst').innerText = '0.0kg';
    document.getElementById('busEst').innerText = '0.0kg';
}

async function getTripRoute(start, end) {
    try {
        const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${start.lng},${start.lat};${end.lng},${end.lat}?geometries=geojson&access_token=${mapboxgl.accessToken}`;
        
        const res = await fetch(url);
        const data = await res.json();

        if (data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            const distanceKm = route.distance / 1000;
            
            // Calculate and display emissions
            const carEst = distanceKm * EMISSION_FACTORS.car;
            const busEst = distanceKm * EMISSION_FACTORS.bus;
            
            document.getElementById('carEst').innerText = carEst.toFixed(2) + 'kg';
            document.getElementById('busEst').innerText = busEst.toFixed(2) + 'kg';

            // Draw route line on map
            if (tripMap.getSource('route')) {
                tripMap.getSource('route').setData(route.geometry);
            } else {
                tripMap.addSource('route', {
                    'type': 'geojson',
                    'data': route.geometry
                });
                tripMap.addLayer({
                    'id': 'route',
                    'type': 'line',
                    'source': 'route',
                    'layout': {
                        'line-join': 'round',
                        'line-cap': 'round'
                    },
                    'paint': {
                        'line-color': '#f2e8cf', // Theme accent
                        'line-width': 5,
                        'line-opacity': 0.9
                    }
                });
            }

            // Fit map to route bounds
            const coordinates = route.geometry.coordinates;
            const bounds = new mapboxgl.LngLatBounds(coordinates[0], coordinates[0]);
            for (const coord of coordinates) {
                bounds.extend(coord);
            }
            tripMap.fitBounds(bounds, { padding: 50 });
        }
    } catch (e) {
        console.error("Mapbox Routing Error", e);
    }
}
