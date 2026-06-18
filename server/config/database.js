const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Путь к БД: используем переменную окружения или стандартный путь в папке database
// На Render используем /tmp или переменную DB_PATH
const dbPath = process.env.DB_PATH || path.join(__dirname, '../database/database.db');

const db = new sqlite3.Database(dbPath);

// Create tables if not exist
db.serialize(() => {
    // Clients table
    db.run(`
        CREATE TABLE IF NOT EXISTS clients (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            phone TEXT NOT NULL,
            email TEXT,
            address TEXT,
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Appointments table
    db.run(`
        CREATE TABLE IF NOT EXISTS appointments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            client_id INTEGER NOT NULL,
            appointment_date DATETIME NOT NULL,
            status TEXT DEFAULT 'pending',
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (client_id) REFERENCES clients(id)
        )
    `);

    // Visits table
    db.run(`
        CREATE TABLE IF NOT EXISTS visits (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            appointment_id INTEGER NOT NULL,
            procedure_type TEXT NOT NULL,
            description TEXT,
            price REAL,
            duration_minutes INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (appointment_id) REFERENCES appointments(id)
        )
    `);

    // Add duration_minutes column if it doesn't exist (migration)
    db.run(`ALTER TABLE visits ADD COLUMN duration_minutes INTEGER`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
            // Column might already exist, ignore error
        }
    });

    // Add photos column to appointments if it doesn't exist (migration)
    db.run(`ALTER TABLE appointments ADD COLUMN photos TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
            // Column might already exist, ignore error
        }
    });

    // Users table
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Procedures table (standard procedures with categories)
    db.run(`
        CREATE TABLE IF NOT EXISTS procedures (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            price REAL NOT NULL,
            duration_minutes INTEGER NOT NULL,
            description TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
});

module.exports = db;
