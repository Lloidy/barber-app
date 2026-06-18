const bcrypt = require('bcrypt');
const db = require('./config/database');

// Hash password for admin user
const hashPassword = async (password) => {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
};

// Seed database with default admin user
const seedAdmin = async () => {
    const password = 'admin123';
    const hashedPassword = await hashPassword(password);
    
    return new Promise((resolve, reject) => {
        db.run(`
            INSERT OR IGNORE INTO users (name, email, password) 
            VALUES ('Admin', 'admin@barber.local', ?)
        `, [hashedPassword], function(err) {
            if (err) {
                console.error('❌ Error seeding admin user:', err);
                reject(err);
            } else {
                console.log('✅ Admin user created successfully!');
                console.log('📧 Email: admin@barber.local');
                console.log('🔑 Password: admin123');
                resolve();
            }
        });
    });
};

// Initialize database
const init = async () => {
    console.log('🚀 Initializing database...');
    
    try {
        await seedAdmin();
        console.log('✅ Database initialization complete!');
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
    }
};

// Run initialization
init();

module.exports = { seedAdmin };
