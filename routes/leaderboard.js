const express = require('express');
const router = express.Router();
const db = require('../database');

// Fetch top 10 users ranked by eco_points
router.get('/', (req, res) => {
    db.all('SELECT username, eco_points FROM Users ORDER BY eco_points DESC LIMIT 10', [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error.' });
        res.json(rows);
    });
});

module.exports = router;
