const db = require('./database.js');

console.log("\n==============================");
console.log("   ECO COMMUTE DATA VIEWER    ");
console.log("==============================\n");

// 1. View all Users
db.all('SELECT id, username, created_at FROM Users', [], (err, rows) => {
    if (err) throw err;
    console.log("--- REGISTERED USERS ---");
    console.table(rows);
    
    // 2. View all Commutes
    db.all('SELECT id, user_id, transport_mode, distance, co2_emission FROM Commutes', [], (err, rows) => {
        if (err) throw err;
        console.log("\n--- RECENT COMMUTES LOGGED ---");
        console.table(rows);
        
        // 3. View the Mock Survey Data
        db.all('SELECT id, name, transport_mode, co2_emission FROM SurveyData', [], (err, rows) => {
            if (err) throw err;
            console.log("\n--- SURVEY DATA (COMMUNITY) ---");
            console.table(rows);
            
            // Close the database safely
            db.close();
            console.log("\nDone checking database!");
        });
    });
});
