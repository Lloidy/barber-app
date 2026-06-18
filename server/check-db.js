const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'database.db'));

console.log('📊 Checking database structure and data...\n');

// Get all tables
db.all("SELECT name FROM sqlite_master WHERE type='table'", (err, tables) => {
    if (err) {
        console.error('Error:', err);
        db.close();
        return;
    }
    
    console.log('📁 Tables found:', tables.map(t => t.name).join(', '));
    console.log('\n');
    
    // Check each table
    tables.forEach(table => {
        const tableName = table.name;
        
        db.all(`SELECT COUNT(*) as count FROM ${tableName}`, (err, result) => {
            if (err) {
                console.error(`Error checking ${tableName}:`, err);
                return;
            }
            
            console.log(`📋 Table "${tableName}": ${result[0].count} rows`);
            
            // Show sample data for main tables
            if (['clients', 'appointments', 'procedures'].includes(tableName)) {
                db.all(`SELECT * FROM ${tableName} LIMIT 3`, (err, rows) => {
                    if (rows && rows.length > 0) {
                        console.log(`   Sample:`, JSON.stringify(rows[0], null, 2));
                    }
                });
            }
        });
    });
    
    setTimeout(() => {
        console.log('\n✅ Check complete!');
        db.close();
    }, 1000);
});
