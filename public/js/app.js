// Centralized App Logic

// Global Auth State
let currentUser = null;

// Check authentication
async function checkAuth() {
    try {
        const res = await fetch('/auth/me');
        if (res.ok) {
            currentUser = await res.json();
            updateNavigation();
            return currentUser;
        }
    } catch (e) {
        console.error("Auth check failed", e);
    }
    updateNavigation();
    return null;
}

// Update Navigation based on Auth State
function updateNavigation() {
    const navLinks = document.getElementById('navLinks');
    if (!navLinks) return;

    if (currentUser) {
        navLinks.innerHTML = `
            <a href="dashboard.html" class="nav-item" id="nav-dashboard"><i class="fa-solid fa-chart-pie"></i> Dashboard</a>
            <a href="log-commute.html" class="nav-item" id="nav-map"><i class="fa-solid fa-map-location-dot"></i> Map & Route</a>
            <a href="transit.html" class="nav-item" id="nav-transit"><i class="fa-solid fa-train-subway"></i> Transit & Carpool</a>
            <a href="community.html" class="nav-item" id="nav-community"><i class="fa-solid fa-users"></i> Community</a>
            
            <div class="user-profile-widget">
                <div class="user-avatar">${currentUser.username.charAt(0).toUpperCase()}</div>
                <div class="user-info">
                    <h4>${currentUser.username}</h4>
                    <p>Eco Explorer</p>
                </div>
            </div>
            
            <a href="#" onclick="handleLogout()" style="margin-top: 1rem;"><i class="fa-solid fa-right-from-bracket"></i> Logout</a>
        `;

        // Add active state to nav depending on current page
        const path = window.location.pathname;
        if (path.includes('dashboard')) document.getElementById('nav-dashboard')?.classList.add('active');
        if (path.includes('log-commute')) document.getElementById('nav-map')?.classList.add('active');
        if (path.includes('transit')) document.getElementById('nav-transit')?.classList.add('active');
        if (path.includes('community')) document.getElementById('nav-community')?.classList.add('active');

    } else {
        navLinks.innerHTML = `
            <a href="index.html#auth-section"><i class="fa-solid fa-user"></i> Login / Register</a>
        `;
    }
}

// Auth Handlers
async function handleLogin(e) {
    e.preventDefault();
    const u = document.getElementById('login-username').value;
    const p = document.getElementById('login-password').value;

    const res = await fetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, password: p })
    });

    const data = await res.json();
    if (res.ok) {
        window.location.href = '/dashboard.html';
    } else {
        alert(data.error || 'Login failed');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const u = document.getElementById('reg-username').value;
    const p = document.getElementById('reg-password').value;

    const res = await fetch('/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, password: p })
    });

    const data = await res.json();
    if (res.ok) {
        alert('Registration successful! You can now log in.');
        document.getElementById('loginForm').style.display = 'block';
        document.getElementById('registerForm').style.display = 'none';

        // Auto-fill login
        document.getElementById('login-username').value = u;
        document.getElementById('login-password').value = p;
    } else {
        alert(data.error || 'Registration failed');
    }
}

async function handleLogout() {
    await fetch('/auth/logout', { method: 'POST' });
    window.location.href = '/index.html';
}

// Helper: Format Dates
function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// Global PWA Service Worker Registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('SW registered', reg.scope))
            .catch(err => console.log('SW registration failed', err));
    });
}
