const db = require('../config/database');

// Get all visits
const getAllVisits = () => {
    return new Promise((resolve, reject) => {
        const query = `
            SELECT v.*, a.appointment_date, c.full_name 
            FROM visits v 
            JOIN appointments a ON v.appointment_id = a.id 
            JOIN clients c ON a.client_id = c.id 
            ORDER BY a.appointment_date DESC
        `;
        db.all(query, [], (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
};

// Get visit by ID
const getVisitById = (id) => {
    return new Promise((resolve, reject) => {
        const query = `
            SELECT v.*, a.appointment_date 
            FROM visits v 
            JOIN appointments a ON v.appointment_id = a.id 
            WHERE v.id = ?
        `;
        db.get(query, [id], (err, row) => {
            if (err) return reject(err);
            resolve(row);
        });
    });
};

// Create visit
const createVisit = (visitData) => {
    const { appointmentId, procedureType, description, price, durationMinutes } = visitData;
    return new Promise((resolve, reject) => {
        const query = `INSERT INTO visits (appointment_id, procedure_type, description, price, duration_minutes) 
                      VALUES (?, ?, ?, ?, ?)`;
        db.run(query, [appointmentId, procedureType, description || null, price || null, durationMinutes || null], function(err) {
            if (err) return reject(err);
            resolve({ id: this.lastID, ...visitData });
        });
    });
};

// Update visit
const updateVisit = (id, visitData) => {
    const { appointmentId, procedureType, description, price, durationMinutes } = visitData;
    return new Promise((resolve, reject) => {
        const query = `UPDATE visits SET appointment_id = ?, procedure_type = ?, description = ?, price = ?, duration_minutes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
        db.run(query, [appointmentId, procedureType, description || null, price || null, durationMinutes || null, id], function(err) {
            if (err) return reject(err);
            resolve({ id, ...visitData });
        });
    });
};

// Delete visit
const deleteVisit = (id) => {
    return new Promise((resolve, reject) => {
        const query = 'DELETE FROM visits WHERE id = ?';
        db.run(query, [id], function(err) {
            if (err) return reject(err);
            resolve({ affected: this.changes });
        });
    });
};

module.exports = {
    getAllVisits,
    getVisitById,
    createVisit,
    updateVisit,
    deleteVisit
};
