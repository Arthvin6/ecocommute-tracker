const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('./auth');

// Create a simulated real-time transit schedule
router.get('/schedule', isAuthenticated, (req, res) => {
    // Generate dates based on right now to make the countdown feel real-time.
    const now = new Date();

    const addMinutes = (mins) => {
        const d = new Date(now.getTime() + mins * 60000);
        return d.toISOString();
    };

    const transitBoard = {
        trains: [
            { line: "Western Line (Fast)", destination: "Churchgate", arrival: addMinutes(2), status: "On Time" },
            { line: "Western Line (Slow)", destination: "Borivali", arrival: addMinutes(5), status: "On Time" },
            { line: "Central Line (Fast)", destination: "CSMT", arrival: addMinutes(12), status: "Delayed" },
            { line: "Harbour Line", destination: "Panvel", arrival: addMinutes(18), status: "On Time" }
        ],
        buses: [
            { route: "BEST 333", destination: "Andheri Station", arrival: addMinutes(4), status: "Arriving" },
            { route: "BEST C-72", destination: "Sion", arrival: addMinutes(15), status: "On Time" },
            { route: "NMMT AC-105", destination: "Vashi", arrival: addMinutes(22), status: "On Time" }
        ]
    };

    res.json(transitBoard);
});

module.exports = router;
