// public/js/weather.js

window.currentWeatherContext = "Weather data unavailable.";

async function fetchWeather() {
    // Default to Mumbai location to match our transit board mock data
    const lat = 19.0760;
    const lon = 72.8777;
    const widget = document.getElementById('weatherWidget');

    try {
        // Open-Meteo is a completely free, open-source weather API requiring no auth key.
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,precipitation&timezone=auto`);
        const data = await response.json();

        const temp = data.current.temperature_2m;
        const code = data.current.weather_code;
        const precip = data.current.precipitation;
        
        let icon = '<i class="fa-solid fa-cloud-sun" style="color: #F59E0B;"></i>';
        let condition = "Clear";
        
        // Basic WMO Weather Code Mapping (Open-Meteo specification)
        // 0 = Clear, 1-3 = Cloudy, 51-67 = Rain, 71-77 = Snow, 95+ = Thunderstorm
        if (code === 0) {
            icon = '<i class="fa-solid fa-sun" style="color: #F59E0B;"></i>';
            condition = "Clear sky";
        } else if (code >= 1 && code <= 3) {
            icon = '<i class="fa-solid fa-cloud" style="color: #94a3b8;"></i>';
            condition = "Partly cloudy";
        } else if (code >= 51 && code <= 67) {
            icon = '<i class="fa-solid fa-cloud-rain" style="color: #3b82f6;"></i>';
            condition = "Raining";
        } else if (code >= 95) {
            icon = '<i class="fa-solid fa-cloud-bolt" style="color: #6366f1;"></i>';
            condition = "Thunderstorm";
        }

        // Global context for the AI Assistant to read!
        window.currentWeatherContext = `Current weather is ${temp}°C, ${condition}. Precipitation is ${precip}mm.`;

        // Update the UI Header Widget
        widget.innerHTML = `${icon} <span style="color: var(--text);">${temp}°C, ${condition}</span>`;

    } catch (e) {
        console.error("Failed to fetch weather data", e);
        widget.innerHTML = '<i class="fa-solid fa-cloud" style="color: #94a3b8;"></i> <span style="color: var(--text-muted);">Weather unavailable</span>';
    }
}

// Automatically fetch on script load
document.addEventListener('DOMContentLoaded', fetchWeather);
