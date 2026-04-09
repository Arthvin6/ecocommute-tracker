require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const db = require('./database'); // Setup database if not already
const authRoutes = require('./routes/auth');
const commuteRoutes = require('./routes/commute');
const analyticsRoutes = require('./routes/analytics');
const surveyRoutes = require('./routes/survey');
const aiRoutes = require('./routes/ai');
const leaderboardRoutes = require('./routes/leaderboard');
const carpoolRoutes = require('./routes/carpool');
const transitRoutes = require('./routes/transit');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session
app.use(session({
    secret: process.env.SESSION_SECRET || 'eco-commute-fallback-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60 * 24 // 1 day
    }
}));

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Passport
const passport = require('passport');
app.use(passport.initialize());
app.use(passport.session());

// Routes
app.use('/auth', authRoutes);
app.use('/api/commutes', commuteRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/survey', surveyRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/carpool', carpoolRoutes);
app.use('/api/transit', transitRoutes);

// Serve public config (Mapbox token) to the frontend
app.get('/api/config', (req, res) => {
    res.json({ mapboxToken: process.env.MAPBOX_TOKEN || '' });
});

// Main entry point for SPA or multi-page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server running efficiently on http://localhost:${PORT}`);
});
