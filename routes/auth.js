const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const db = require('../database');

// Middleware to check if user is logged in
const isAuthenticated = (req, res, next) => {
    if (req.session.userId) return next();
    res.status(401).json({ error: 'Unauthorized' });
};

// ========== PASSPORT GOOGLE OAUTH ==========
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3000/auth/google/callback'
}, (accessToken, refreshToken, profile, done) => {
    const googleUsername = profile.displayName || profile.emails[0].value;
    const googleId = profile.id;

    // Check if user already exists by google_id
    db.get('SELECT * FROM Users WHERE google_id = ?', [googleId], (err, existingUser) => {
        if (err) return done(err);

        if (existingUser) {
            return done(null, existingUser);
        }

        // Create new user from Google profile
        db.run('INSERT INTO Users (username, password, google_id) VALUES (?, ?, ?)',
            [googleUsername, 'GOOGLE_OAUTH', googleId],
            function (err) {
                if (err) {
                    // Username conflict — append random suffix
                    const fallback = googleUsername + '_' + googleId.slice(-4);
                    db.run('INSERT INTO Users (username, password, google_id) VALUES (?, ?, ?)',
                        [fallback, 'GOOGLE_OAUTH', googleId],
                        function (err2) {
                            if (err2) return done(err2);
                            db.get('SELECT * FROM Users WHERE id = ?', [this.lastID], (e, newUser) => done(e, newUser));
                        }
                    );
                    return;
                }
                db.get('SELECT * FROM Users WHERE id = ?', [this.lastID], (e, newUser) => done(e, newUser));
            }
        );
    });
}));

passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser((id, done) => {
    db.get('SELECT * FROM Users WHERE id = ?', [id], (err, user) => done(err, user));
});

// Google OAuth Routes
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get('/google/callback',
    passport.authenticate('google', { failureRedirect: '/' }),
    (req, res) => {
        // Set session manually so it works with our existing session-based auth
        req.session.userId = req.user.id;
        req.session.username = req.user.username;
        res.redirect('/dashboard.html');
    }
);

// ========== EXISTING AUTH ROUTES ==========

// Register
router.post('/register', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password required.' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        db.run('INSERT INTO Users (username, password) VALUES (?, ?)', [username, hashedPassword], function (err) {
            if (err) {
                if (err.message.includes('UNIQUE constraint failed')) {
                    return res.status(400).json({ error: 'Username already exists.' });
                }
                return res.status(500).json({ error: 'Database error.' });
            }
            res.status(201).json({ message: 'User registered successfully!' });
        });
    } catch (e) {
        res.status(500).json({ error: 'Server error during hashing' });
    }
});

// Login
router.post('/login', (req, res) => {
    const { username, password } = req.body;

    db.get('SELECT * FROM Users WHERE username = ?', [username], async (err, user) => {
        if (err) return res.status(500).json({ error: 'Database error.' });
        if (!user) return res.status(401).json({ error: 'Invalid username or password.' });

        // Block Google-only accounts from password login
        if (user.password === 'GOOGLE_OAUTH') {
            return res.status(401).json({ error: 'This account uses Google Sign-In. Please use the Google button.' });
        }

        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(401).json({ error: 'Invalid username or password.' });

        req.session.userId = user.id;
        req.session.username = user.username;
        res.json({ message: 'Logged in successfully!', username: user.username });
    });
});

// Logout
router.post('/logout', (req, res) => {
    req.session.destroy();
    res.json({ message: 'Logged out successfully!' });
});

// Check Current User Status
router.get('/me', isAuthenticated, (req, res) => {
    db.get('SELECT eco_points FROM Users WHERE id = ?', [req.session.userId], (err, row) => {
        const points = row ? row.eco_points : 0;
        res.json({ username: req.session.username, id: req.session.userId, eco_points: points });
    });
});

module.exports = router;
module.exports.isAuthenticated = isAuthenticated;
