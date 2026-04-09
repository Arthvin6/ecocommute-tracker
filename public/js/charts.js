async function fetchDashboardData() {
    try {
        const [userRes, surveyRes] = await Promise.all([
            fetch('/api/analytics/summary'),
            fetch('/api/analytics/survey')
        ]);

        if (userRes.ok && surveyRes.ok) {
            const userData = await userRes.json();
            const surveyData = await surveyRes.json();

            // Setup KPI numbers safely
            const tC = document.getElementById('totalCo2');
            if (tC) tC.innerText = userData.totalCO2;

            const tD = document.getElementById('totalDistance');
            if (tD) tD.innerText = userData.totalDistance;

            const gC = document.getElementById('globalCo2');
            if (gC) gC.innerText = surveyData.activeUsers || "0"; // Assuming we want Active Users for the 3rd stat

            const pS = document.getElementById('potentialSaving');
            if (pS) pS.innerText = surveyData.potentialSaving || "0";

            // Update Monthly Carbon Budget Bar
            const budgetLimit = userData.budgetLimit || 30.0;
            const currentCO2 = parseFloat(userData.totalCO2) || 0;
            const budgetStatusText = document.getElementById('budgetStatusText');
            const budgetProgressBar = document.getElementById('budgetProgressBar');
            const budgetWarning = document.getElementById('budgetWarning');

            if (budgetStatusText && budgetProgressBar) {
                budgetStatusText.innerText = `${currentCO2.toFixed(2)} / ${budgetLimit.toFixed(2)} kg CO₂`;
                
                let percentage = (currentCO2 / budgetLimit) * 100;
                if (percentage > 100) percentage = 100;
                
                budgetProgressBar.style.width = `${percentage}%`;

                if (currentCO2 >= budgetLimit) {
                    budgetProgressBar.style.background = 'var(--danger)';
                    if (budgetWarning) budgetWarning.style.display = 'block';
                } else if (currentCO2 > budgetLimit * 0.8) {
                    budgetProgressBar.style.background = 'var(--warning)';
                    if (budgetWarning) budgetWarning.style.display = 'none';
                } else {
                    budgetProgressBar.style.background = 'var(--success)';
                    if (budgetWarning) budgetWarning.style.display = 'none';
                }
            }

            // Gamification UI Updates
            const streakCountText = document.getElementById('streakCountText');
            if (streakCountText) {
                streakCountText.innerText = `${userData.streakCount || 0} Day Streak`;
            }

            const badgesContainer = document.getElementById('badgesContainer');
            if (badgesContainer && userData.badges) {
                if (userData.badges.length > 0) {
                    badgesContainer.innerHTML = '';
                    userData.badges.forEach(badge => {
                        const bSpan = document.createElement('span');
                        bSpan.style.background = 'var(--primary)';
                        bSpan.style.color = '#fff';
                        bSpan.style.padding = '0.35rem 0.75rem';
                        bSpan.style.borderRadius = '20px';
                        bSpan.style.fontSize = '0.8rem';
                        bSpan.style.fontWeight = '600';
                        bSpan.innerText = badge;
                        badgesContainer.appendChild(bSpan);
                    });
                } else {
                    badgesContainer.innerHTML = '<span style="font-size: 0.85rem; color: var(--text-muted);">Log commutes to earn badges...</span>';
                }
            }

            // Generate eco-fact comparison
            const ecoFactEl = document.getElementById('ecoFact');
            if (ecoFactEl) {
                const saving = parseFloat(surveyData.potentialSaving) || 0;
                ecoFactEl.innerText = getEcoFact(saving);
            }

            // Render Suggestions
            const suggestionBox = document.getElementById('suggestionsList');
            if (suggestionBox) {
                suggestionBox.innerHTML = '';
                if (userData.suggestions && userData.suggestions.length > 0) {
                    userData.suggestions.forEach(s => {
                        const li = document.createElement('li');
                        li.innerText = s;
                        suggestionBox.appendChild(li);
                    });
                } else {
                    suggestionBox.innerHTML = '<li>Log more commutes to receive personalized recommendations!</li>';
                }
            }

            // Prepare Chart Data safely
            const mC = document.getElementById('modeChart');
            if (mC) renderPieChart('modeChart', userData.modeCounts);

            const sC = document.getElementById('surveyChart');
            if (sC) renderBarChart('surveyChart', userData.co2ByMode || {});

            // New UI Function
            if (typeof fetchRecentCommutes === 'function') fetchRecentCommutes();

            // Gamification Badge Logic
            const myPoints = currentUser && currentUser.eco_points ? currentUser.eco_points : 0;
            const badge = document.getElementById('userLevelBadge');
            if (badge) {
                badge.style.display = 'inline-block';
                if (myPoints >= 500) {
                    badge.innerHTML = '<i class="fa-solid fa-earth-americas"></i> Planet Saver';
                    badge.style.background = '#FFF3E0';
                    badge.style.color = '#E6A047'; 
                } else if (myPoints >= 300) {
                    badge.innerHTML = '<i class="fa-solid fa-tree"></i> Forest Guardian';
                    badge.style.background = '#E8F5E9';
                    badge.style.color = '#2D6A4F'; 
                } else if (myPoints >= 100) {
                    badge.innerHTML = '<i class="fa-solid fa-seedling"></i> Green Commuter';
                    badge.style.background = '#E0F2F1';
                    badge.style.color = '#40916C'; 
                } else {
                    badge.innerHTML = '<i class="fa-solid fa-leaf"></i> Eco-Seedling';
                    badge.style.background = '#F5F5F5';
                    badge.style.color = '#777777';
                }
            }

        }
    } catch (e) {
        console.error("Failed to load dashboard data", e);
    }
}

// Data Export Function
function exportData() {
    window.location.href = '/api/commutes/export';
}

// Chart Options Config for Dark Mode
const chartConfig = {
    color: '#333333',
    plugins: {
        legend: { labels: { color: '#555555', font: { family: 'Outfit' } } }
    }
};

const palette = [
    'rgba(45, 106, 79, 0.8)',    // Forest Green
    'rgba(230, 160, 71, 0.8)',   // Warm Amber
    'rgba(64, 145, 108, 0.8)',   // Sage
    'rgba(193, 87, 74, 0.8)',    // Terracotta
    'rgba(130, 177, 255, 0.8)',  // Soft Blue
    'rgba(183, 228, 199, 0.8)'   // Light Mint
];

let pieChartInstance = null;
let barChartInstance = null;

function renderPieChart(elementId, modeData) {
    const ctx = document.getElementById(elementId).getContext('2d');
    const labels = Object.keys(modeData);
    const data = Object.values(modeData);

    if (labels.length === 0) {
        // Dummy data if empty
        labels.push('No Data');
        data.push(1);
    }

    if (pieChartInstance) {
        pieChartInstance.destroy();
    }

    pieChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: palette,
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: chartConfig.plugins,
            cutout: '70%'
        }
    });
}

function renderBarChart(elementId, modeData) {
    const ctx = document.getElementById(elementId).getContext('2d');
    const labels = Object.keys(modeData);
    const data = Object.values(modeData);

    if (labels.length === 0) {
        labels.push('No Data');
        data.push(0);
    }

    if (barChartInstance) {
        barChartInstance.destroy();
    }

    barChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Personal CO₂ Emitted (kg)',
                data: data,
                backgroundColor: palette,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: chartConfig.plugins,
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(0, 0, 0, 0.06)' },
                    ticks: { color: '#777' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#777' }
                }
            }
        }
    });
}

async function fetchRecentCommutes() {
    try {
        const res = await fetch('/api/commutes');
        const data = await res.json();

        const listDiv = document.getElementById('recentCommutesList');
        if (!listDiv) return;

        listDiv.innerHTML = '';

        if (!data || data.length === 0) {
            listDiv.innerHTML = '<div style="padding: 1rem 0;">No tracked commutes yet.</div>';
            return;
        }

        // Show last 5
        data.slice(0, 5).forEach(c => {
            const row = document.createElement('div');
            row.style.cssText = 'display:flex; padding: 0.75rem 0; border-bottom: 1px solid rgba(255,255,255,0.05); align-items:center;';

            row.innerHTML = `
                <div style="flex:1; color:var(--text-muted);">${c.date}</div>
                <div style="flex:1;">${c.transport_mode}</div>
                <div style="flex:1;">${c.distance} km</div>
                <div style="flex:2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${c.source} &rarr; ${c.destination}">${c.source} &rarr; ${c.destination}</div>
                <div style="flex:1; color:var(--primary); font-weight:bold;">${c.co2_emission} kg</div>
            `;
            listDiv.appendChild(row);
        });

    } catch (e) {
        console.error(e);
    }
}

// Eco-Fact: Convert CO₂ savings into relatable real-world comparisons
function getEcoFact(kgCO2) {
    if (kgCO2 <= 0) return "Log your commutes to start seeing your real-world impact here!";

    const kg = kgCO2.toFixed(1);
    const facts = [
        `🌳 Saving ${kg} kg of CO₂ is the same as what ${(kgCO2 / 21).toFixed(1)} tree(s) absorb in an entire year. Every commute counts!`,
        `📱 By saving ${kg} kg of CO₂, you've offset the energy needed to fully charge ${Math.round(kgCO2 / 0.008)} smartphones. That's a lot of scrolling!`,
        `💡 Your ${kg} kg CO₂ saving is equivalent to keeping an LED bulb switched off for ${Math.round(kgCO2 / 0.005)} hours straight.`,
        `🚗 Saving ${kg} kg of CO₂ is the same as taking a car off the road for ${(kgCO2 / 0.19).toFixed(1)} km. Fewer emissions, cleaner air!`,
        `🎈 Your ${kg} kg saving means ${Math.round(kgCO2 * 556)} liters of CO₂ that won't end up warming our atmosphere. Well done!`,
        `🏠 That ${kg} kg of CO₂ you saved? It's equivalent to the emissions from powering an average home for ${(kgCO2 / 17).toFixed(1)} day(s).`,
        `✈️ Saving ${kg} kg of CO₂ is like choosing not to fly ${(kgCO2 / 0.255).toFixed(1)} km. Your green commute makes a real difference!`,
        `🥩 Your ${kg} kg CO₂ saving has the same climate impact as skipping ${(kgCO2 / 6.6).toFixed(1)} beef burger(s). Small choices, big impact!`,
    ];

    return facts[Math.floor(Math.random() * facts.length)];
}
