const express = require('express');
const router = express.Router();
const db = require('../database');
const { isAuthenticated } = require('./auth');

// Get generic carpool matches based on recent mock data
router.get('/matches', isAuthenticated, (req, res) => {
    // Usually we would match source/destination coordinates.
    // For this prototype, we'll return a localized mock list of "users" offering a ride.

    const mockMatches = [
        {
            id: 1,
            driver: "Aarav M.",
            route: "Andheri East ➔ Bandra Kurla Complex (BKC)",
            time: "Tomorrow, 08:30 AM",
            seats: 2,
            co2Savings: "2.4kg"
        },
        {
            id: 2,
            driver: "Priya S.",
            route: "Powai ➔ SEEPZ",
            time: "Today, 06:15 PM",
            seats: 3,
            co2Savings: "1.1kg"
        },
        {
            id: 3,
            driver: "Rahul K.",
            route: "Borivali ➔ Malad Mindspace",
            time: "Tomorrow, 09:00 AM",
            seats: 1,
            co2Savings: "1.8kg"
        }
    ];

    res.json({ matches: mockMatches });
});

module.exports = router;
