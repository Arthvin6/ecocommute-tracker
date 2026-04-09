const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const csv = require('csv-parser'); // We will need to npm install csv-parser

const dbPath = path.resolve(__dirname, 'ecocommute.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');

        // Define schemas
        db.serialize(() => {
            // Users table: store user credentials
            db.run(`CREATE TABLE IF NOT EXISTS Users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                eco_points INTEGER DEFAULT 0,
                google_id TEXT,
                streak_count INTEGER DEFAULT 0,
                monthly_budget REAL DEFAULT 30.0,
                badges TEXT DEFAULT '[]',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`, () => {
                // Safely migrate existing databases
                db.run('ALTER TABLE Users ADD COLUMN eco_points INTEGER DEFAULT 0', () => {});
                db.run('ALTER TABLE Users ADD COLUMN google_id TEXT', () => {});
                db.run('ALTER TABLE Users ADD COLUMN streak_count INTEGER DEFAULT 0', () => {});
                db.run('ALTER TABLE Users ADD COLUMN monthly_budget REAL DEFAULT 30.0', () => {});
                db.run('ALTER TABLE Users ADD COLUMN badges TEXT DEFAULT "[]"', () => {});
            });

            // Commutes table: store individual daily commutes
            db.run(`CREATE TABLE IF NOT EXISTS Commutes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                date TEXT NOT NULL,
                transport_mode TEXT NOT NULL,
                distance REAL NOT NULL,
                source TEXT NOT NULL,
                destination TEXT NOT NULL,
                co2_emission REAL NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES Users(id)
            )`);

            // SurveyData table: store Google Forms mock data
            db.run(`CREATE TABLE IF NOT EXISTS SurveyData (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                date TEXT,
                transport_mode TEXT,
                distance REAL,
                source TEXT,
                destination TEXT,
                co2_emission REAL
            )`, (err) => {
                // If table is successfully created (or exists), load mock data from CSV if empty
                if (!err) {
                    loadMockSurveyData();
                }
            });
        });
    }
});

// Helper function to insert mock data if the table is empty
function loadMockSurveyData() {
    db.get("SELECT COUNT(*) as count FROM SurveyData", (err, row) => {
        if (!err && row.count === 0) {
            console.log("Loading mock survey data...");
            const mockData = [
                { name: 'Student A', date: '2026-03-01', transport_mode: 'Car', distance: 12.5, source: 'Uptown', destination: 'Campus', co2_emission: 2.4 },
                { name: 'Student B', date: '2026-03-01', transport_mode: 'Bus', distance: 8.0, source: 'Downtown', destination: 'Campus', co2_emission: 0.6 },
                { name: 'Student C', date: '2026-03-02', transport_mode: 'Bicycle', distance: 3.2, source: 'Hostel', destination: 'Campus', co2_emission: 0.0 },
                { name: 'Student D', date: '2026-03-02', transport_mode: 'Walking', distance: 1.5, source: 'Nearby Apt', destination: 'Campus', co2_emission: 0.0 },
                { name: 'Student E', date: '2026-03-03', transport_mode: 'Car', distance: 20.0, source: 'Suburb', destination: 'Campus', co2_emission: 3.8 }
            ];

            const stmt = db.prepare(`INSERT INTO SurveyData (name, date, transport_mode, distance, source, destination, co2_emission) VALUES (?, ?, ?, ?, ?, ?, ?)`);
            mockData.forEach(d => {
                stmt.run(d.name, d.date, d.transport_mode, d.distance, d.source, d.destination, d.co2_emission);
            });
            stmt.finalize();
            console.log("Mock survey data loaded.");
        }
    });
}

module.exports = db;
