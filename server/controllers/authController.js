const db = require('../config/database');
const { generateToken } = require('../services/authService');

const login = (email, password) => {
    return new Promise((resolve, reject) => {
        const query = 'SELECT * FROM users WHERE email = ?';
        db.get(query, [email], (err, user) => {
            if (err) {
                return reject(err);
            }
            
            if (!user) {
                return resolve(null);
            }
            
            // For demo purposes - in production use proper password hashing
            // Password 'admin123' hashed with bcrypt
            const bcrypt = require('bcrypt');
            bcrypt.compare(password, user.password, (err, isMatch) => {
                if (err) return reject(err);
                if (!isMatch) return resolve(null);
                
                const token = generateToken(user);
                resolve({ user, token });
            });
        });
    });
};

module.exports = { login };
