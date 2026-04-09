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
            // Update user's eco_points
            db.run('UPDATE Users SET eco_points = MAX(0, eco_points + ?) WHERE id = ?', [pointsToAdd, req.session.userId], (err2) => {
                if (err2) console.error("Failed to add points", err2);
                res.status(201).json({ message: 'Commute successfully logged.', id: newCommuteId, co2_emission, points_earned: pointsToAdd });
            });
        }
    );
});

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
