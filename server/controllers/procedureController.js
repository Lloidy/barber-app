const db = require('../config/database');

// Get all procedures
const getAllProcedures = () => {
    return new Promise((resolve, reject) => {
        const query = 'SELECT * FROM procedures ORDER BY category, name';
        db.all(query, [], (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
};

// Get procedure by ID
const getProcedureById = (id) => {
    return new Promise((resolve, reject) => {
        const query = 'SELECT * FROM procedures WHERE id = ?';
        db.get(query, [id], (err, row) => {
            if (err) return reject(err);
            resolve(row);
        });
    });
};

// Create procedure
const createProcedure = (procedureData) => {
    const { name, category, price, durationMinutes, description } = procedureData;
    return new Promise((resolve, reject) => {
        const query = `INSERT INTO procedures (name, category, price, duration_minutes, description) 
                      VALUES (?, ?, ?, ?, ?)`;
        db.run(query, [name, category, price, durationMinutes, description || null], function(err) {
            if (err) return reject(err);
            resolve({ id: this.lastID, ...procedureData });
        });
    });
};

// Update procedure
const updateProcedure = (id, procedureData) => {
    const { name, category, price, durationMinutes, description } = procedureData;
    return new Promise((resolve, reject) => {
        const query = `UPDATE procedures SET name = ?, category = ?, price = ?, duration_minutes = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
        db.run(query, [name, category, price, durationMinutes, description || null, id], function(err) {
            if (err) return reject(err);
            resolve({ id, ...procedureData });
        });
    });
};

// Delete procedure
const deleteProcedure = (id) => {
    return new Promise((resolve, reject) => {
        const query = 'DELETE FROM procedures WHERE id = ?';
        db.run(query, [id], function(err) {
            if (err) return reject(err);
            resolve({ affected: this.changes });
        });
    });
};

// Get all categories
const getCategories = () => {
    return new Promise((resolve, reject) => {
        const query = 'SELECT DISTINCT category FROM procedures ORDER BY category';
        db.all(query, [], (err, rows) => {
            if (err) return reject(err);
            resolve(rows.map(row => row.category));
        });
    });
};

module.exports = {
    getAllProcedures,
    getProcedureById,
    createProcedure,
    updateProcedure,
    deleteProcedure,
    getCategories
};
