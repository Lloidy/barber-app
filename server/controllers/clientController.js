const db = require('../config/database');

const API_URL = process.env.API_URL || 'http://localhost:3000';

// Get all clients
const getAllClients = () => {
    return new Promise((resolve, reject) => {
        const query = 'SELECT * FROM clients ORDER BY created_at DESC';
        db.all(query, [], (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
};

// Get client by ID
const getClientById = (id) => {
    return new Promise((resolve, reject) => {
        const query = 'SELECT * FROM clients WHERE id = ?';
        db.get(query, [id], (err, row) => {
            if (err) return reject(err);
            resolve(row);
        });
    });
};

// Create client
const createClient = (clientData) => {
    const { fullName, phone, email, address, notes } = clientData;
    return new Promise((resolve, reject) => {
        const query = `INSERT INTO clients (full_name, phone, email, address, notes) 
                      VALUES (?, ?, ?, ?, ?)`;
        db.run(query, [fullName, phone, email || null, address || null, notes || null], function(err) {
            if (err) return reject(err);
            resolve({ id: this.lastID, ...clientData });
        });
    });
};

// Update client
const updateClient = (id, clientData) => {
    const { fullName, phone, email, address, notes } = clientData;
    return new Promise((resolve, reject) => {
        const query = `UPDATE clients SET full_name = ?, phone = ?, email = ?, address = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
        db.run(query, [fullName, phone, email || null, address || null, notes || null, id], function(err) {
            if (err) return reject(err);
            resolve({ id, ...clientData });
        });
    });
};

// Delete client
const deleteClient = (id) => {
    return new Promise((resolve, reject) => {
        const query = 'DELETE FROM clients WHERE id = ?';
        db.run(query, [id], function(err) {
            if (err) return reject(err);
            resolve({ affected: this.changes });
        });
    });
};

// Get client visits (all appointments with their procedures)
const getClientVisits = (id) => {
    return new Promise((resolve, reject) => {
        // Сначала получаем все записи клиента
        const appointmentsQuery = `
            SELECT a.*, c.full_name, c.phone 
            FROM appointments a 
            JOIN clients c ON a.client_id = c.id 
            WHERE a.client_id = ?
            ORDER BY a.appointment_date DESC
        `;
        
        db.all(appointmentsQuery, [id], (err, appointments) => {
            if (err) return reject(err);
            
            // Для каждой записи получаем процедуры
            const promises = appointments.map(apt => {
                return new Promise((resolveVisit, rejectVisit) => {
                    const visitsQuery = `
                        SELECT v.*, a.appointment_date, a.status, a.photos 
                        FROM visits v 
                        JOIN appointments a ON v.appointment_id = a.id 
                        WHERE v.appointment_id = ?
                    `;
                    
                    db.all(visitsQuery, [apt.id], (err, visits) => {
                        if (err) return rejectVisit(err);
                        
                        // Parse photos
                        let photos = [];
                        if (apt.photos) {
                            try {
                                const photosArray = JSON.parse(apt.photos);
                                photos = photosArray.map(photo => `${API_URL}${photo}`);
                            } catch (e) {
                                photos = [];
                            }
                        }
                        
                        // Если есть процедуры - возвращаем их, если нет - пустой массив
                        const visitData = visits.map(v => ({
                            ...v,
                            photos: photos
                        }));
                        
                        // Если процедур нет, создаем одну запись с данными записи
                        if (visitData.length === 0) {
                            resolveVisit([{
                                id: apt.id,
                                appointment_id: apt.id,
                                procedure_type: 'Запись без процедур',
                                description: apt.notes || '',
                                price: 0,
                                duration_minutes: 0,
                                appointment_date: apt.appointment_date,
                                status: apt.status,
                                photos: photos,
                                client_name: apt.full_name,
                                client_phone: apt.phone
                            }]);
                        } else {
                            resolveVisit(visitData);
                        }
                    });
                });
            });
            
            Promise.all(promises)
                .then(results => {
                    // Объединяем все результаты в один массив
                    const allVisits = results.flat();
                    resolve(allVisits);
                })
                .catch(reject);
        });
    });
};

module.exports = {
    getAllClients,
    getClientById,
    createClient,
    updateClient,
    deleteClient,
    getClientVisits
};
