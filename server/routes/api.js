const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const upload = require('../middleware/upload');

const authController = require('../controllers/authController');
const clientController = require('../controllers/clientController');
const appointmentController = require('../controllers/appointmentController');
const visitController = require('../controllers/visitController');
const procedureController = require('../controllers/procedureController');
const { authenticate } = require('../middleware/auth');

// Auth routes
router.post('/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const result = await authController.login(email, password);
        
        if (!result) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }
        
        res.json({ 
            message: 'Login successful', 
            user: result.user,
            token: result.token 
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.post('/auth/logout', (req, res) => {
    res.json({ message: 'Logout successful' });
});

// Client routes
router.get('/clients', authenticate, (req, res) => {
    clientController.getAllClients()
        .then(clients => res.json(clients))
        .catch(err => res.status(500).json({ message: err.message }));
});

router.get('/clients/:id', authenticate, (req, res) => {
    clientController.getClientById(req.params.id)
        .then(client => {
            if (!client) return res.status(404).json({ message: 'Client not found' });
            res.json(client);
        })
        .catch(err => res.status(500).json({ message: err.message }));
});

router.post('/clients', authenticate, (req, res) => {
    clientController.createClient(req.body)
        .then(client => {
            // Send Telegram notification if configured
            const telegram = require('../services/telegramService');
            telegram.sendAppointmentNotification({ status: 'Новый клиент' }, req.body.fullName);
            res.status(201).json(client);
        })
        .catch(err => res.status(500).json({ message: err.message }));
});

router.put('/clients/:id', authenticate, (req, res) => {
    clientController.updateClient(req.params.id, req.body)
        .then(client => {
            if (!client) return res.status(404).json({ message: 'Client not found' });
            res.json(client);
        })
        .catch(err => res.status(500).json({ message: err.message }));
});

router.delete('/clients/:id', authenticate, (req, res) => {
    clientController.deleteClient(req.params.id)
        .then(result => {
            if (result.affected === 0) return res.status(404).json({ message: 'Client not found' });
            res.json({ message: 'Client deleted successfully' });
        })
        .catch(err => res.status(500).json({ message: err.message }));
});

router.get('/clients/:id/visits', authenticate, (req, res) => {
    clientController.getClientVisits(req.params.id)
        .then(visits => res.json(visits))
        .catch(err => res.status(500).json({ message: err.message }));
});

// Appointment routes
router.get('/appointments', authenticate, (req, res) => {
    appointmentController.getAllAppointments()
        .then(appointments => res.json(appointments))
        .catch(err => res.status(500).json({ message: err.message }));
});

router.get('/appointments/dates', authenticate, (req, res) => {
    const { startDate, endDate } = req.query;
    appointmentController.getAppointmentsForCalendar(startDate, endDate)
        .then(appointments => res.json(appointments))
        .catch(err => res.status(500).json({ message: err.message }));
});

router.get('/appointments/available-times', authenticate, (req, res) => {
    const { date } = req.query;
    appointmentController.getAvailableTimes(date)
        .then(times => res.json(times))
        .catch(err => res.status(500).json({ message: err.message }));
});

router.get('/appointments/:id', authenticate, (req, res) => {
    appointmentController.getAppointmentById(req.params.id)
        .then(appointment => {
            if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
            res.json(appointment);
        })
        .catch(err => res.status(500).json({ message: err.message }));
});

router.get('/appointments/:id/visits', authenticate, (req, res) => {
    appointmentController.getAppointmentVisits(req.params.id)
        .then(visits => res.json(visits))
        .catch(err => res.status(500).json({ message: err.message }));
});

router.post('/appointments', authenticate, (req, res) => {
    appointmentController.createAppointment(req.body)
        .then(appointment => {
            // Send Telegram notification
            const telegram = require('../services/telegramService');
            telegram.sendAppointmentNotification(appointment, req.body.clientName);
            res.status(201).json(appointment);
        })
        .catch(err => res.status(500).json({ message: err.message }));
});

router.put('/appointments/:id', authenticate, (req, res) => {
    appointmentController.updateAppointment(req.params.id, req.body)
        .then(appointment => {
            if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
            // Send Telegram notification
            const telegram = require('../services/telegramService');
            telegram.sendUpdateNotification(appointment, req.body.clientName);
            res.json(appointment);
        })
        .catch(err => res.status(500).json({ message: err.message }));
});

router.delete('/appointments/:id', authenticate, (req, res) => {
    appointmentController.deleteAppointment(req.params.id)
        .then(result => {
            if (result.affected === 0) return res.status(404).json({ message: 'Appointment not found' });
            res.json({ message: 'Appointment deleted successfully' });
        })
        .catch(err => res.status(500).json({ message: err.message }));
});

// Photo upload routes
router.post('/appointments/:id/photos', authenticate, upload.array('photos', 5), async (req, res) => {
    try {
        const appointmentId = req.params.id;
        const photos = req.files.map(file => `/uploads/appointments/${file.filename}`);
        
        const result = await appointmentController.addPhotos(appointmentId, photos);
        res.json({ message: 'Photos uploaded successfully', photos });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.delete('/appointments/:id/photos/:photoName', authenticate, async (req, res) => {
    try {
        const appointmentId = req.params.id;
        const photoName = req.params.photoName;
        
        const result = await appointmentController.removePhoto(appointmentId, photoName);
        res.json({ message: 'Photo deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Visit routes
router.get('/visits', authenticate, (req, res) => {
    visitController.getAllVisits()
        .then(visits => res.json(visits))
        .catch(err => res.status(500).json({ message: err.message }));
});

router.post('/visits', authenticate, (req, res) => {
    visitController.createVisit(req.body)
        .then(visit => res.status(201).json(visit))
        .catch(err => res.status(500).json({ message: err.message }));
});

router.put('/visits/:id', authenticate, (req, res) => {
    visitController.updateVisit(req.params.id, req.body)
        .then(visit => {
            if (!visit) return res.status(404).json({ message: 'Visit not found' });
            res.json(visit);
        })
        .catch(err => res.status(500).json({ message: err.message }));
});

router.delete('/visits/:id', authenticate, (req, res) => {
    visitController.deleteVisit(req.params.id)
        .then(result => {
            if (result.affected === 0) return res.status(404).json({ message: 'Visit not found' });
            res.json({ message: 'Visit deleted successfully' });
        })
        .catch(err => res.status(500).json({ message: err.message }));
});

// Procedure routes
router.get('/procedures', authenticate, (req, res) => {
    procedureController.getAllProcedures()
        .then(procedures => res.json(procedures))
        .catch(err => res.status(500).json({ message: err.message }));
});

router.get('/procedures/categories', authenticate, (req, res) => {
    procedureController.getCategories()
        .then(categories => res.json(categories))
        .catch(err => res.status(500).json({ message: err.message }));
});

router.get('/procedures/:id', authenticate, (req, res) => {
    procedureController.getProcedureById(req.params.id)
        .then(procedure => {
            if (!procedure) return res.status(404).json({ message: 'Procedure not found' });
            res.json(procedure);
        })
        .catch(err => res.status(500).json({ message: err.message }));
});

router.post('/procedures', authenticate, (req, res) => {
    procedureController.createProcedure(req.body)
        .then(procedure => res.status(201).json(procedure))
        .catch(err => res.status(500).json({ message: err.message }));
});

router.put('/procedures/:id', authenticate, (req, res) => {
    procedureController.updateProcedure(req.params.id, req.body)
        .then(procedure => {
            if (!procedure) return res.status(404).json({ message: 'Procedure not found' });
            res.json(procedure);
        })
        .catch(err => res.status(500).json({ message: err.message }));
});

router.delete('/procedures/:id', authenticate, (req, res) => {
    procedureController.deleteProcedure(req.params.id)
        .then(result => {
            if (result.affected === 0) return res.status(404).json({ message: 'Procedure not found' });
            res.json({ message: 'Procedure deleted successfully' });
        })
        .catch(err => res.status(500).json({ message: err.message }));
});

// Export routes
router.get('/export/clients', authenticate, (req, res) => {
    const exportService = require('../services/exportService');
    exportService.exportClients()
        .then(file => res.download(file))
        .catch(err => res.status(500).json({ message: err.message }));
});

router.get('/export/appointments', authenticate, (req, res) => {
    const exportService = require('../services/exportService');
    exportService.exportAppointments()
        .then(file => res.download(file))
        .catch(err => res.status(500).json({ message: err.message }));
});

module.exports = router;
