const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const axios = require('axios');

// Локальная БД
const localDbPath = path.join(__dirname, '../database/database.db');
const localDb = new sqlite3.Database(localDbPath);

// URL Render приложения (замените на свой!)
const RENDER_API_URL = 'https://ВАШ-АПП.onrender.com/api';
const RENDER_AUTH_TOKEN = 'ВАШ_JWT_ТОКЕН';

console.log('🚀 Starting data migration...');

// Получаем все данные из локальной БД
Promise.all([
    new Promise((resolve, reject) => {
        localDb.all('SELECT * FROM clients', [], (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    }),
    new Promise((resolve, reject) => {
        localDb.all('SELECT * FROM procedures', [], (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    }),
    new Promise((resolve, reject) => {
        localDb.all('SELECT * FROM users', [], (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    })
])
.then(([clients, procedures, users]) => {
    console.log(`📊 Found: ${clients.length} clients, ${procedures.length} procedures, ${users.length} users`);
    
    // Отправляем данные на Render
    sendToRender('/clients', clients);
    sendToRender('/procedures', procedures);
    
    console.log('✅ Migration started! Check Render logs.');
})
.catch(err => {
    console.error('❌ Error:', err);
})
.finally(() => {
    localDb.close();
});

function sendToRender(endpoint, data) {
    data.forEach(async (item) => {
        try {
            await axios.post(`${RENDER_API_URL}${endpoint}`, item, {
                headers: {
                    'Authorization': `Bearer ${RENDER_AUTH_TOKEN}`
                }
            });
            console.log(`✅ Sent: ${item.full_name || item.name || item.id}`);
        } catch (error) {
            console.error(`❌ Error sending ${item.id}:`, error.message);
        }
    });
}
