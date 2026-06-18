require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database
const db = require('./config/database');

// Создаем папки для загрузок если их нет (для Render)
const uploadsDir = path.join(__dirname, 'uploads/appointments');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json());

// Статические файлы: фронтенд и загрузки
// Фронтенд в /app/server/frontend/dist (относительно __dirname=/app/server)
const frontendDist = path.join(__dirname, 'frontend/dist');
const uploadsPath = path.join(__dirname, 'uploads/appointments');

console.log(`📂 Frontend dist path: ${frontendDist}`);
console.log(`📂 Uploads path: ${uploadsPath}`);
console.log(`📂 Frontend exists: ${fs.existsSync(frontendDist)}`);

app.use(express.static(frontendDist));
app.use('/uploads', express.static(uploadsPath));

// Routes
const apiRouter = require('./routes/api');
app.use('/api', apiRouter);

// Serve frontend (SPA routing)
app.get('*', (req, res) => {
    // Если это API запрос — не отправляем index.html
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        return res.status(404).json({ message: 'Not found' });
    }
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({ message: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
    console.log(`🔌 Backend API: http://localhost:${PORT}/api`);
    
    // Initialize database after server starts
    console.log('🚀 Initializing database...');
    const { seedAdmin } = require('./seed');
    seedAdmin().then(() => {
        console.log('✅ Database initialization complete!');
    }).catch(err => {
        console.error('❌ Database initialization failed:', err);
    });
});

module.exports = app;
