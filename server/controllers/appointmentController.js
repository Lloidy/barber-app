const db = require('../config/database');
const fs = require('fs');
const path = require('path');

const API_URL = process.env.API_URL || 'http://localhost:3000';

// Get appointments by date range
const getAppointmentsByDate = (date) => {
    return new Promise((resolve, reject) => {
        const query = `
            SELECT a.*, c.full_name, c.phone 
            FROM appointments a 
            JOIN clients c ON a.client_id = c.id 
            WHERE DATE(a.appointment_date) = DATE(?)
            ORDER BY a.appointment_date
        `;
        db.all(query, [date], (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
};

// Get all appointments
const getAllAppointments = () => {
    return new Promise((resolve, reject) => {
        const query = `
            SELECT a.*, c.full_name, c.phone 
            FROM appointments a 
            JOIN clients c ON a.client_id = c.id 
            ORDER BY a.appointment_date DESC
        `;
        db.all(query, [], (err, rows) => {
            if (err) return reject(err);
            
            // Parse photos and convert to full URLs
            rows.forEach(row => {
                if (row.photos) {
                    try {
                        const photosArray = JSON.parse(row.photos);
                        row.photos = photosArray.map(photo => `${API_URL}${photo}`);
                    } catch (e) {
                        row.photos = [];
                    }
                } else {
                    row.photos = [];
                }
            });
            
            resolve(rows);
        });
    });
};

// Get available times for a date
const getAvailableTimes = (date) => {
    return new Promise((resolve, reject) => {
        // Get existing appointments for the date
        const query = `
            SELECT appointment_date 
            FROM appointments 
            WHERE DATE(appointment_date) = DATE(?)
            ORDER BY appointment_date
        `;
        db.all(query, [date], (err, rows) => {
            if (err) return reject(err);
            
            // Generate available times (every 30 minutes from 9:00 to 20:00)
            const availableTimes = [];
            const startHour = 9;
            const endHour = 20;
            
            for (let hour = startHour; hour <= endHour; hour++) {
                for (let minute = 0; minute < 60; minute += 30) {
                    if (hour === endHour && minute > 0) break;
                    
                    const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
                    const isBooked = rows.some(app => {
                        const appTime = new Date(app.appointment_date).getHours() + ':' + 
                                       new Date(app.appointment_date).getMinutes();
                        return appTime === time;
                    });
                    
                    if (!isBooked) {
                        availableTimes.push(time);
                    }
                }
            }
            
            resolve(availableTimes);
        });
    });
};

// Get appointment by ID
const getAppointmentById = (id) => {
    return new Promise((resolve, reject) => {
        const query = `
            SELECT a.*, c.full_name, c.phone, c.email, c.address 
            FROM appointments a 
            JOIN clients c ON a.client_id = c.id 
            WHERE a.id = ?
        `;
        db.get(query, [id], (err, row) => {
            if (err) return reject(err);
            
            // Parse photos and convert to full URLs
            if (row && row.photos) {
                try {
                    const photosArray = JSON.parse(row.photos);
                    row.photos = photosArray.map(photo => `${API_URL}${photo}`);
                } catch (e) {
                    row.photos = [];
                }
            } else {
                row.photos = [];
            }
            
            resolve(row);
        });
    });
};

// Get appointment visits
const getAppointmentVisits = (id) => {
    return new Promise((resolve, reject) => {
        const query = `
            SELECT v.*, a.appointment_date, a.status 
            FROM visits v 
            JOIN appointments a ON v.appointment_id = a.id 
            WHERE v.appointment_id = ?
            ORDER BY v.created_at DESC
        `;
        db.all(query, [id], (err, rows) => {
            if (err) return reject(err);
            resolve(rows || []);
        });
    });
};

// Create appointment
const createAppointment = (appointmentData) => {
    const { clientId, appointmentDate, status, notes } = appointmentData;
    return new Promise((resolve, reject) => {
        const query = `INSERT INTO appointments (client_id, appointment_date, status, notes) 
                      VALUES (?, ?, ?, ?)`;
        db.run(query, [clientId, appointmentDate, status || 'pending', notes || null], function(err) {
            if (err) return reject(err);
            resolve({ id: this.lastID, ...appointmentData });
        });
    });
};

// Update appointment
const updateAppointment = (id, appointmentData) => {
    const { clientId, appointmentDate, status, notes } = appointmentData;
    return new Promise((resolve, reject) => {
        const query = `UPDATE appointments SET client_id = ?, appointment_date = ?, status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
        db.run(query, [clientId, appointmentDate, status, notes || null, id], function(err) {
            if (err) return reject(err);
            resolve({ id, ...appointmentData });
        });
    });
};

// Delete appointment
const deleteAppointment = (id) => {
    return new Promise((resolve, reject) => {
        const query = 'DELETE FROM appointments WHERE id = ?';
        db.run(query, [id], function(err) {
            if (err) return reject(err);
            resolve({ affected: this.changes });
        });
    });
};

// Get appointments for calendar
const getAppointmentsForCalendar = (startDate, endDate) => {
    return new Promise((resolve, reject) => {
        const query = `
            SELECT a.*, c.full_name 
            FROM appointments a 
            JOIN clients c ON a.client_id = c.id 
            WHERE DATE(a.appointment_date) BETWEEN DATE(?) AND DATE(?)
            ORDER BY a.appointment_date
        `;
        db.all(query, [startDate, endDate], (err, rows) => {
            if (err) return reject(err);
            
            // Parse photos and convert to full URLs
            rows.forEach(row => {
                if (row.photos) {
                    try {
                        const photosArray = JSON.parse(row.photos);
                        row.photos = photosArray.map(photo => `${API_URL}${photo}`);
                    } catch (e) {
                        row.photos = [];
                    }
                } else {
                    row.photos = [];
                }
            });
            
            resolve(rows);
        });
    });
};

// Add photos to appointment
const addPhotos = (id, newPhotos) => {
    return new Promise((resolve, reject) => {
        // First get existing photos
        const getQuery = 'SELECT photos FROM appointments WHERE id = ?';
        db.get(getQuery, [id], (err, row) => {
            if (err) return reject(err);
            if (!row) return reject(new Error('Appointment not found'));
            
            // Parse existing photos or initialize empty array
            let existingPhotos = [];
            if (row.photos) {
                try {
                    existingPhotos = JSON.parse(row.photos);
                } catch (e) {
                    existingPhotos = [];
                }
            }
            
            // Add new photos
            const updatedPhotos = [...existingPhotos, ...newPhotos];
            
            // Update appointment
            const updateQuery = 'UPDATE appointments SET photos = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
            db.run(updateQuery, [JSON.stringify(updatedPhotos), id], function(err) {
                if (err) return reject(err);
                resolve({ id, photos: updatedPhotos });
            });
        });
    });
};

// Remove photo from appointment
const removePhoto = (id, photoName) => {
    return new Promise((resolve, reject) => {
        // Get existing photos
        const getQuery = 'SELECT photos FROM appointments WHERE id = ?';
        db.get(getQuery, [id], (err, row) => {
            if (err) return reject(err);
            if (!row) return reject(new Error('Appointment not found'));
            
            // Parse existing photos
            let existingPhotos = [];
            if (row.photos) {
                try {
                    existingPhotos = JSON.parse(row.photos);
                } catch (e) {
                    existingPhotos = [];
                }
            }
            
            // Filter out the photo to delete
            const updatedPhotos = existingPhotos.filter(photo => !photo.includes(photoName));
            
            // Delete file from filesystem
            const filePath = path.join(__dirname, '..', photoName);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
            
            // Update appointment
            const updateQuery = 'UPDATE appointments SET photos = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
            db.run(updateQuery, [JSON.stringify(updatedPhotos), id], function(err) {
                if (err) return reject(err);
                resolve({ id, photos: updatedPhotos });
            });
        });
    });
};

module.exports = {
    getAppointmentsByDate,
    getAllAppointments,
    getAvailableTimes,
    getAppointmentById,
    getAppointmentVisits,
    createAppointment,
    updateAppointment,
    deleteAppointment,
    getAppointmentsForCalendar,
    addPhotos,
    removePhoto
};
