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
