const express = require('express');
const router = express.Router();
const db = require('../database');
const { isAuthenticated } = require('./auth');

// Get generic analytic summary for personal dashboard
router.get('/summary', isAuthenticated, (req, res) => {
    // We want total CO2, total distance, and mode distribution
    db.all('SELECT transport_mode, distance, co2_emission FROM Commutes WHERE user_id = ?', [req.session.userId], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error.' });

        let totalDistance = 0;
        let totalCO2 = 0;
        const modeCounts = {};
        const co2ByMode = {};
        const suggestions = [];

        rows.forEach(row => {
            const co2Amt = parseFloat(row.co2_emission) || 0;
            totalDistance += parseFloat(row.distance) || 0;
            totalCO2 += co2Amt;
            modeCounts[row.transport_mode] = (modeCounts[row.transport_mode] || 0) + 1;
            co2ByMode[row.transport_mode] = (co2ByMode[row.transport_mode] || 0) + co2Amt;
        });

        // Generate suggestions organically
        const frequentMode = Object.keys(modeCounts).reduce((a, b) => modeCounts[a] > modeCounts[b] ? a : b, null);

        if (frequentMode === 'Car') {
            suggestions.push("You frequently drive. Consider carpooling or switching to public transit (Bus/Metro) for significant emission reduction.");
        }

        let shortCarTrips = rows.filter(r => r.transport_mode === 'Car' && r.distance < 3).length;
        if (shortCarTrips > 0) {
            suggestions.push(`You drove ${shortCarTrips} times for trips under 3km. Switching to walking or cycling for these trips can reduce your footprint to zero.`);
        }

        if (totalCO2 > 50) {
            suggestions.push("Your emission trend is high. Try scheduling remote work days if possible, or adopt sustainable transit modes.");
        } else if (totalCO2 > 0 && totalCO2 <= 10) {
            suggestions.push("Great job keeping your emissions low! You're an eco-champion.");
        } else if (totalCO2 === 0) {
            suggestions.push("Perfect absolute zero emissions! Keep up the sustainable transport.");
        }

        // Fetch user Gamification data
        db.get('SELECT monthly_budget, streak_count, badges FROM Users WHERE id = ?', [req.session.userId], (err2, userRow) => {
            let limit = 30.0;
            let streak = 0;
            let badges = [];
            if (userRow) {
                limit = userRow.monthly_budget;
                streak = userRow.streak_count;
                try { badges = JSON.parse(userRow.badges || '[]'); } catch(e){}
            }

            res.json({
                totalDistance: totalDistance.toFixed(2),
                totalCO2: totalCO2.toFixed(2),
                modeCounts,
                co2ByMode,
                suggestions,
                budgetLimit: limit,
                streakCount: streak,
                badges: badges
            });
        });
    });
});

// Get Survey/Global Group Analytics
router.get('/survey', isAuthenticated, (req, res) => {
    const userId = req.session.userId;

    // Calculate potential saving from user's OWN commutes
    db.all('SELECT transport_mode, distance, co2_emission FROM Commutes WHERE user_id = ?', [userId], (err1, userRows) => {
        if (err1) return res.status(500).json({ error: 'Database error.' });

        let potentialSaving = 0;
        userRows.forEach(row => {
            if (row.transport_mode === 'Car' || row.transport_mode === 'Motorbike') {
                const busAlt = (parseFloat(row.distance) || 0) * 0.08;
                potentialSaving += ((parseFloat(row.co2_emission) || 0) - busAlt);
            }
        });

        // Count total registered users
        db.get('SELECT COUNT(*) as count FROM Users', [], (err2, userCount) => {
            if (err2) return res.status(500).json({ error: 'Database error.' });

            res.json({
                activeUsers: userCount ? userCount.count : 0,
                potentialSaving: potentialSaving > 0 ? potentialSaving.toFixed(2) : "0.00",
            });
        });
    });
});

module.exports = router;
