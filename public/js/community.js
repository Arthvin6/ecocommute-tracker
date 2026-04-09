// Community / Survey Logic

let leaderboardChartInstance = null;

async function fetchLeaderboard() {
    try {
        const res = await fetch('/api/leaderboard');
        const data = await res.json();

        if (res.ok) {
            populateTable(data);
            renderLeaderboardChart(data);
        } else {
            console.error("Failed to fetch leaderboard", data.error);
        }
    } catch (e) {
        console.error("Network error fetching leaderboard", e);
    }
}

function populateTable(data) {
    const tbody = document.getElementById('leaderboardBody');
    tbody.innerHTML = '';

    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;">No community data logged yet.</td></tr>';
        return;
    }

    data.forEach((row, index) => {
        const tr = document.createElement('tr');

        let rankHtml = `#${index + 1}`;
        if (index === 0) {
            tr.className = 'top-row';
            rankHtml = '<i class="fa-solid fa-medal" style="color:#F59E0B"></i> 1st';
        } else if (index === 1) {
            rankHtml = '<i class="fa-solid fa-medal" style="color:#e2e8f0"></i> 2nd';
        } else if (index === 2) {
            rankHtml = '<i class="fa-solid fa-medal" style="color:#b45309"></i> 3rd';
        }

        tr.innerHTML = `
            <td>${rankHtml}</td>
            <td><strong>${row.username}</strong></td>
            <td style="color:var(--primary); font-weight:bold;">${row.eco_points}</td>
        `;
        tbody.appendChild(tr);
    });
}

function renderLeaderboardChart(data) {
    const ctx = document.getElementById('leaderboardChart').getContext('2d');

    // Sort by points to make a nice chart
    const sortedData = [...data].sort((a, b) => b.eco_points - a.eco_points);

    const labels = sortedData.map(d => d.username);
    // Cut off if too many people for a sensible bar chart
    const chartLabels = labels.slice(0, 20);
    const chartPoints = sortedData.slice(0, 20).map(d => d.eco_points);

    if (leaderboardChartInstance) {
        leaderboardChartInstance.destroy();
    }

    leaderboardChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: chartLabels,
            datasets: [{
                label: 'Eco Points',
                data: chartPoints,
                backgroundColor: 'rgba(45, 106, 79, 0.8)',
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#555555', font: { family: 'Outfit' } } }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(0, 0, 0, 0.06)' },
                    ticks: { color: '#777' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#777', maxRotation: 45, minRotation: 45 }
                }
            }
        }
    });
}

async function submitSurvey(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;

    const payload = {
        name: document.getElementById('surveyName').value,
        date: document.getElementById('surveyDate').value,
        transport_mode: document.getElementById('surveyMode').value,
        distance: document.getElementById('surveyDistance').value,
        source: document.getElementById('surveySource').value,
        destination: document.getElementById('surveyDest').value
    };

    try {
        const res = await fetch('/api/survey/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await res.json();
        const msgDiv = document.getElementById('surveyMessage');
        if (res.ok) {
            msgDiv.innerText = `Success! Calculated CO₂: ${data.co2_emission} kg`;
            document.getElementById('surveyDistance').value = '';
            fetchLeaderboard(); // Refresh table
        } else {
            msgDiv.style.color = "var(--danger)";
            msgDiv.innerText = data.error || "Submission failed.";
        }
    } catch (err) {
        console.error(err);
    }
    btn.disabled = false;
}

// File Upload Drag & Drop logic
const dropArea = document.getElementById('dropArea');
const fileInput = document.getElementById('csvFileInput');

['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropArea.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) { e.preventDefault(); e.stopPropagation(); }

['dragenter', 'dragover'].forEach(eventName => {
    dropArea.addEventListener(eventName, () => dropArea.classList.add('dragover'), false);
});

['dragleave', 'drop'].forEach(eventName => {
    dropArea.addEventListener(eventName, () => dropArea.classList.remove('dragover'), false);
});

dropArea.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length > 0) {
        fileInput.files = files;
        updateFileName();
    }
});

function updateFileName() {
    const file = document.getElementById('csvFileInput').files[0];
    const display = document.getElementById('fileNameDisplay');
    const btn = document.getElementById('uploadBtn');

    if (file) {
        display.innerHTML = `<strong style="color:var(--success)">${file.name}</strong> selected`;
        btn.disabled = false;
    } else {
        display.innerHTML = '<strong>Click to select a CSV file</strong><br>or drag and drop here';
        btn.disabled = true;
    }
}

async function uploadCSV(e) {
    e.preventDefault();
    const file = document.getElementById('csvFileInput').files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('csvFile', file);

    const btn = document.getElementById('uploadBtn');
    const msgDiv = document.getElementById('uploadMessage');

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Uploading...';

    try {
        const res = await fetch('/api/survey/upload', {
            method: 'POST',
            body: formData
        });

        const data = await res.json();
        if (res.ok) {
            msgDiv.style.color = "var(--success)";
            msgDiv.innerText = data.message;
            fetchLeaderboard();
        } else {
            msgDiv.style.color = "var(--danger)";
            msgDiv.innerText = data.error || "Upload failed.";
        }
    } catch (err) {
        console.error(err);
        msgDiv.style.color = "var(--danger)";
        msgDiv.innerText = "Network error during upload.";
    }

    btn.innerHTML = '<i class="fa-solid fa-upload"></i> Upload & Process file';
}

// --- Carpool & Transit Logic --- //

async function fetchCarpoolMatches() {
    try {
        const res = await fetch('/api/carpool/matches');
        const data = await res.json();
        const container = document.getElementById('carpoolMatchesContainer');
        
        container.innerHTML = '';
        data.matches.forEach(match => {
            container.innerHTML += `
                <div style="background: rgba(0,0,0,0.02); border: 1px solid var(--border); padding: 1rem; border-radius: 8px; display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <strong style="color: var(--text);">${match.driver}</strong>
                        <div style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.25rem;"><i class="fa-solid fa-route"></i> ${match.route}</div>
                        <div style="font-size: 0.85rem; color: var(--text-muted);"><i class="fa-regular fa-clock"></i> ${match.time}</div>
                    </div>
                    <div style="text-align: right;">
                        <div style="background: #E8F5E9; color: var(--success); padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.8rem; font-weight: bold; display: inline-block; margin-bottom: 0.5rem;"><i class="fa-solid fa-leaf"></i> Saves ${match.co2Savings}</div>
                        <div><button class="btn btn-outline" style="padding: 0.3rem 0.75rem; font-size: 0.85rem;"><i class="fa-solid fa-hand-pointer"></i> Request (${match.seats} seats left)</button></div>
                    </div>
                </div>
            `;
        });
    } catch (e) {
        console.error("Error fetching carpool matches", e);
    }
}

async function fetchTransitBoard() {
    try {
        const res = await fetch('/api/transit/schedule');
        const data = await res.json();
        const container = document.getElementById('transitBoardContainer');
        
        container.innerHTML = '<h4 style="font-size:0.9rem; color:var(--text); margin-top:0.5rem;">Local Trains</h4>';
        data.trains.forEach(t => {
            const timeStr = new Date(t.arrival).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            container.innerHTML += `
                <div style="display:flex; justify-content:space-between; padding: 0.5rem; border-bottom: 1px solid rgba(0,0,0,0.05); font-size: 0.9rem;">
                    <span><strong>${t.destination}</strong> <span style="color:var(--text-muted); font-size:0.8rem;">(${t.line})</span></span>
                    <span><span style="color:${t.status === 'On Time' ? 'var(--success)' : 'var(--warning)'}">${t.status}</span> • ${timeStr} </span>
                </div>
            `;
        });

        container.innerHTML += '<h4 style="font-size:0.9rem; color:var(--text); margin-top:1rem;">BEST Buses</h4>';
        data.buses.forEach(b => {
            const timeStr = new Date(b.arrival).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            container.innerHTML += `
                <div style="display:flex; justify-content:space-between; padding: 0.5rem; border-bottom: 1px solid rgba(0,0,0,0.05); font-size: 0.9rem;">
                    <span><strong>${b.route}</strong> <span style="color:var(--text-muted); font-size:0.8rem;">to ${b.destination}</span></span>
                    <span><span style="color:var(--primary)">${b.status}</span> • ${timeStr} </span>
                </div>
            `;
        });
    } catch (e) {
        console.error("Error fetching transit board", e);
    }
}
