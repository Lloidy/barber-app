const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath);

console.log('🚀 Running database migrations...');

// Migration for photos column in appointments
db.run(`ALTER TABLE appointments ADD COLUMN photos TEXT`, (err) => {
    if (err && err.message.includes('duplicate column')) {
        console.log('✅ Column "photos" already exists in appointments');
    } else if (err) {
        console.error('❌ Error adding photos column:', err.message);
    } else {
        console.log('✅ Added "photos" column to appointments');
    }
    
    // Migration for duration_minutes in visits
    db.run(`ALTER TABLE visits ADD COLUMN duration_minutes INTEGER`, (err) => {
        if (err && err.message.includes('duplicate column')) {
            console.log('✅ Column "duration_minutes" already exists in visits');
        } else if (err) {
            console.error('❌ Error adding duration_minutes column:', err.message);
        } else {
            console.log('✅ Added "duration_minutes" column to visits');
        }
        
        db.close((err) => {
            if (err) {
                console.error('❌ Error closing database:', err);
            } else {
                console.log('✅ Migrations complete!');
            }
        });
    });
});
