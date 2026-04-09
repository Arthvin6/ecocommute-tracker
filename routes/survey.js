const express = require('express');
const router = express.Router();
const multer = require('multer');
const csv = require('csv-parser');
const stream = require('stream');
const db = require('../database');
const { isAuthenticated } = require('./auth');

// Setup multer for memory storage
const upload = multer({ storage: multer.memoryStorage() });

// Emission factors (kg CO2 per km)
const emissionFactors = {
    'Walking': 0.0,
    'Bicycle': 0.0,
    'Bus': 0.08,
    'Metro': 0.04,
    'Car': 0.19, // Average petrol car
    'Motorbike': 0.11
};

// POST: Add a single survey entry (like a Google Form)
router.post('/submit', isAuthenticated, (req, res) => {
    const { name, date, transport_mode, distance, source, destination } = req.body;

    if (!name || !date || !transport_mode || !distance || !source || !destination) {
        return res.status(400).json({ error: 'All fields are required.' });
    }

    const dist = parseFloat(distance);
    const factor = emissionFactors[transport_mode] !== undefined ? emissionFactors[transport_mode] : 0.1;
    const co2_emission = (dist * factor).toFixed(2); // Calculate CO2

    db.run(
        `INSERT INTO SurveyData (name, date, transport_mode, distance, source, destination, co2_emission) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [name, date, transport_mode, dist, source, destination, co2_emission],
        function (err) {
            if (err) return res.status(500).json({ error: 'Database error while saving survey.' });
            res.status(201).json({ message: 'Survey entry logged successfully.', co2_emission });
        }
    );
});

// POST: Upload a CSV file and batch insert
router.post('/upload', isAuthenticated, upload.single('csvFile'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No CSV file uploaded.' });
    }

    const results = [];
    const bufferStream = new stream.PassThrough();
    bufferStream.end(req.file.buffer);

    bufferStream
        .pipe(csv())
        .on('data', (data) => {
            // Trim and standardize keys if needed, assuming keys match DB cols roughly
            const name = data.name || data.Name;
            const date = data.date || data.Date || new Date().toISOString().split('T')[0];
            const transport_mode = data.transport_mode || data.Transport || data['Transport Mode'] || 'Car';
            const distance = parseFloat(data.distance || data.Distance || 0);
            const source = data.source || data.Source || 'Unknown';
            const destination = data.destination || data.Destination || 'Unknown';

            let co2_emission = parseFloat(data.co2_emission || data.CO2);
            if (isNaN(co2_emission)) {
                const factor = emissionFactors[transport_mode] !== undefined ? emissionFactors[transport_mode] : 0.1;
                co2_emission = parseFloat((distance * factor).toFixed(2));
            }

            if (name && !isNaN(distance)) {
                results.push([name, date, transport_mode, distance, source, destination, co2_emission]);
            }
        })
        .on('end', () => {
            if (results.length === 0) {
                return res.status(400).json({ error: 'No valid data found in CSV.' });
            }

            db.serialize(() => {
                db.run('BEGIN TRANSACTION');
                const stmt = db.prepare(`INSERT INTO SurveyData (name, date, transport_mode, distance, source, destination, co2_emission) VALUES (?, ?, ?, ?, ?, ?, ?)`);
                results.forEach(row => {
                    stmt.run(...row);
                });
                stmt.finalize();
                db.run('COMMIT', (err) => {
                    if (err) return res.status(500).json({ error: 'Failed to batch insert data.' });
                    res.json({ message: `Successfully imported ${results.length} records.` });
                });
            });
        })
        .on('error', (err) => {
            res.status(500).json({ error: 'Error parsing CSV file.' });
        });
});

// GET: Community Leaderboard data
router.get('/leaderboard', isAuthenticated, (req, res) => {
    const query = `
        SELECT name, 
               SUM(distance) as total_distance, 
               SUM(co2_emission) as total_co2, 
               COUNT(*) as trips
        FROM SurveyData 
        GROUP BY name 
        ORDER BY total_co2 ASC, total_distance DESC
        LIMIT 50
    `;

    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error fetching leaderboard.' });

        // Also get all distinct transport modes used by each person (optional enhancement)
        // For now, returning basic aggregation is enough.
        res.json(rows);
    });
});

module.exports = router;
