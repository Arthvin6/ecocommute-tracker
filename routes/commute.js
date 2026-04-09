const express = require('express');
const router = express.Router();
const db = require('../database');
const { isAuthenticated } = require('./auth');

// Emission factors (kg CO2 per km)
const emissionFactors = {
    'Walking': 0.0,
    'Bicycle': 0.0,
    'Bus': 0.08,
    'Metro': 0.04,
    'Car': 0.19, // Average petrol car
    'Motorbike': 0.11
};

// Get all commutes for the current user
router.get('/', isAuthenticated, (req, res) => {
    db.all('SELECT * FROM Commutes WHERE user_id = ? ORDER BY date DESC', [req.session.userId], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error.' });
        res.json(rows);
    });
});

// Add a new commute
router.post('/', isAuthenticated, (req, res) => {
    const { date, transport_mode, distance, source, destination } = req.body;

    if (!date || !transport_mode || !distance || !source || !destination) {
        return res.status(400).json({ error: 'All fields are required.' });
    }

    const dist = parseFloat(distance);
    const factor = emissionFactors[transport_mode] !== undefined ? emissionFactors[transport_mode] : 0.1;
    const co2_emission = (dist * factor).toFixed(2); // Calculate CO2

    // Calculate eco points
    let pointsToAdd = 0;
    if (transport_mode === 'Walking' || transport_mode === 'Bicycle') pointsToAdd = 50;
    else if (transport_mode === 'Bus' || transport_mode === 'Metro') pointsToAdd = 20;
    else if (transport_mode === 'Car' || transport_mode === 'Motorbike') pointsToAdd = -10;

    db.run(
        `INSERT INTO Commutes (user_id, date, transport_mode, distance, source, destination, co2_emission) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [req.session.userId, date, transport_mode, dist, source, destination, co2_emission],
        function (err) {
            if (err) return res.status(500).json({ error: 'Database error.' });
            
            const newCommuteId = this.lastID;
            
            // Check previous commutes to calculate streak
            db.get(`SELECT date FROM Commutes WHERE user_id = ? AND id != ? ORDER BY date DESC LIMIT 1`, [req.session.userId, newCommuteId], (err, lastCommute) => {
                let newStreak = 1; // Default if no previous or streak broken
                
                if (lastCommute) {
                    const today = new Date(date).setHours(0,0,0,0);
                    const lastDate = new Date(lastCommute.date).setHours(0,0,0,0);
                    const diffDays = Math.round((today - lastDate) / (1000 * 60 * 60 * 24));
                    
                    if (diffDays === 1) { // logged yesterday
                        db.get('SELECT streak_count FROM Users WHERE id = ?', [req.session.userId], (err, row) => {
                            newStreak = (row ? row.streak_count : 0) + 1;
                            updateUserStats(req.session.userId, pointsToAdd, newStreak, res, newCommuteId, co2_emission);
                        });
                        return;
                    } else if (diffDays === 0) { // already logged today
                        db.get('SELECT streak_count FROM Users WHERE id = ?', [req.session.userId], (err, row) => {
                            newStreak = row ? row.streak_count : 1;
                            updateUserStats(req.session.userId, pointsToAdd, newStreak, res, newCommuteId, co2_emission);
                        });
                        return;
                    }
                }
                updateUserStats(req.session.userId, pointsToAdd, newStreak, res, newCommuteId, co2_emission);
            });
        }
    );
});

// Helper to update points, streak, and badges
function updateUserStats(userId, pointsToAdd, newStreak, res, newCommuteId, co2_emission) {
    db.get('SELECT eco_points, badges FROM Users WHERE id = ?', [userId], (err, user) => {
        if (err || !user) return res.status(500).json({ error: 'Database error.' });
        
        let newPoints = Math.max(0, user.eco_points + pointsToAdd);
        let badgesArray = [];
        try { badgesArray = JSON.parse(user.badges || '[]'); } catch(e){}
        
        // Gamification milestones
        let unlockedNewBadge = false;
        
        const checkBadge = (name) => {
            if (!badgesArray.includes(name)) {
                badgesArray.push(name);
                unlockedNewBadge = true;
            }
        };

        if (newPoints >= 100) checkBadge("Earth Saver 🌍");
        if (newPoints >= 500) checkBadge("Carbon Zero Pro 🏆");
        if (newStreak >= 3) checkBadge("3-Day Streak 🔥");
        if (newStreak >= 7) checkBadge("7-Day Streak 🌟");
        
        const updatedBadgesStr = JSON.stringify(badgesArray);

        db.run('UPDATE Users SET eco_points = ?, streak_count = ?, badges = ? WHERE id = ?', 
               [newPoints, newStreak, updatedBadgesStr, userId], (err2) => {
            if (err2) console.error("Failed to update stats", err2);
            res.status(201).json({ 
                message: 'Commute successfully logged.', 
                id: newCommuteId, 
                co2_emission, 
                points_earned: pointsToAdd,
                new_streak: newStreak,
                new_badge: unlockedNewBadge ? badgesArray[badgesArray.length-1] : null
            });
        });
    });
}

// Delete a commute
router.delete('/:id', isAuthenticated, (req, res) => {
    db.run('DELETE FROM Commutes WHERE id = ? AND user_id = ?', [req.params.id, req.session.userId], function (err) {
        if (err) return res.status(500).json({ error: 'Database error.' });
        if (this.changes === 0) return res.status(404).json({ error: 'Commute not found or unauthorized.' });
        res.json({ message: 'Commute deleted.' });
    });
});

// Export Personal Commute Data as CSV
router.get('/export', isAuthenticated, (req, res) => {
    db.all('SELECT date, transport_mode, distance, source, destination, co2_emission FROM Commutes WHERE user_id = ? ORDER BY date DESC', [req.session.userId], (err, rows) => {
        if (err) return res.status(500).send('Database error.');

        const fields = ['Date', 'Transport Mode', 'Distance (km)', 'Source', 'Destination', 'CO2 Emission (kg)'];
        const csvRows = [fields.join(',')];

        rows.forEach(row => {
            // Format date as readable YYYY-MM-DD
            let dateStr = row.date;
            try {
                const d = new Date(row.date);
                if (!isNaN(d)) dateStr = d.toISOString().split('T')[0];
            } catch (e) {}

            const rowData = [
                `="${dateStr}"`,  // the = prefix forces Excel to treat it as pure text, preventing ########
                row.transport_mode,
                row.distance,
                `"${row.source}"`,
                `"${row.destination}"`,
                row.co2_emission
            ];
            csvRows.push(rowData.join(','));
        });

        const csvString = csvRows.join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="my_eco_commutes.csv"');
        res.status(200).send(csvString);
    });
});

module.exports = router;
