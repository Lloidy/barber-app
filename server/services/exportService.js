const db = require('../config/database');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;

// Export clients to CSV
const exportClients = async () => {
    const clients = await getAllClients();
    
    const csvWriter = createCsvWriter({
        path: 'exports/clients.csv',
        header: [
            { id: 'id', title: 'ID' },
            { id: 'full_name', title: 'ФИО' },
            { id: 'phone', title: 'Телефон' },
            { id: 'email', title: 'Email' },
            { id: 'address', title: 'Адрес' },
            { id: 'notes', title: 'Примечания' },
            { id: 'created_at', title: 'Создано' }
        ]
    });
    
    await csvWriter.writeRecords(clients);
    return 'exports/clients.csv';
};

// Export appointments to CSV
const exportAppointments = async () => {
    const appointments = await getAllAppointments();
    
    const csvWriter = createCsvWriter({
        path: 'exports/appointments.csv',
        header: [
            { id: 'id', title: 'ID' },
            { id: 'full_name', title: 'Клиент' },
            { id: 'phone', title: 'Телефон' },
            { id: 'appointment_date', title: 'Дата/Время' },
            { id: 'status', title: 'Статус' },
            { id: 'notes', title: 'Примечания' }
        ]
    });
    
    await csvWriter.writeRecords(appointments);
    return 'exports/appointments.csv';
};

const getAllClients = () => {
    return new Promise((resolve, reject) => {
        const query = 'SELECT * FROM clients ORDER BY created_at DESC';
        db.all(query, [], (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
};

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
            resolve(rows);
        });
    });
};

module.exports = {
    exportClients,
    exportAppointments
};
