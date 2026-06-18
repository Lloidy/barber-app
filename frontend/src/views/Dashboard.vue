<template>
    <div class="container">
        <div class="stats">
            <div class="stat-card">
                <h3>{{ clientsCount }}</h3>
                <p>Клиентов</p>
            </div>
            <div class="stat-card">
                <h3>{{ appointmentsCount }}</h3>
                <p>Записей на неделю</p>
            </div>
            <div class="stat-card">
                <h3>{{ todayAppointments }}</h3>
                <p>Сегодня</p>
            </div>
            <div class="stat-card">
                <h3>{{ completedAppointments }}</h3>
                <p>Выполнено</p>
            </div>
        </div>
        
        <div class="latest-appointments">
            <h2>Последние записи</h2>
            <div class="appointment-list">
                <div v-for="appointment in recentAppointments" :key="appointment.id" class="appointment-item">
                    <div class="appointment-client">{{ appointment.full_name }}</div>
                    <div class="appointment-date">{{ formatDate(appointment.appointment_date) }}</div>
                    <div class="appointment-status" :class="appointment.status">
                        {{ getStatusText(appointment.status) }}
                    </div>
                </div>
                <button v-if="recentAppointments.length === 0" class="no-data">Нет записей</button>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';

const clientsCount = ref(0);
const appointmentsCount = ref(0);
const todayAppointments = ref(0);
const completedAppointments = ref(0);
const recentAppointments = ref([]);

onMounted(async () => {
    try {
        // Get clients count
        const clientsResponse = await axios.get('/clients');
        clientsCount.value = clientsResponse.data.length;
        
        // Get appointments
        const appointmentsResponse = await axios.get('/appointments');
        const appointments = appointmentsResponse.data;
        
        appointmentsCount.value = appointments.length;
        completedAppointments.value = appointments.filter(a => a.status === 'completed').length;
        
        // Today's appointments
        const today = new Date().toISOString().split('T')[0];
        todayAppointments.value = appointments.filter(a => 
            a.appointment_date.startsWith(today)
        ).length;
        
        // Recent appointments
        recentAppointments.value = appointments.slice(0, 5);
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
});

const formatDate = (dateString) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('ru-RU', {
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit'
    }).format(date);
};

const getStatusText = (status) => {
    const statusMap = {
        pending: 'Ожидается',
        confirmed: 'Подтверждено',
        completed: 'Выполнено',
        cancelled: 'Отменено'
    };
    return statusMap[status] || status;
};
</script>

<style scoped>
.container {
    padding: 20px;
}

.stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 20px;
    margin-bottom: 30px;
}

.stat-card {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 20px;
    border-radius: 12px;
    text-align: center;
    transition: transform 0.3s ease;
}

.stat-card:hover {
    transform: translateY(-5px);
}

.stat-card h3 {
    font-size: 2em;
    margin-bottom: 10px;
}

.stat-card p {
    font-size: 0.9em;
    opacity: 0.8;
}

.latest-appointments {
    background: #f8f9fa;
    padding: 20px;
    border-radius: 12px;
}

.latest-appointments h2 {
    margin-bottom: 20px;
    color: #333;
}

.appointment-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.appointment-item {
    background: white;
    padding: 15px;
    border-radius: 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.appointment-client {
    font-weight: 600;
    color: #333;
}

.appointment-date {
    color: #666;
    margin: 0 20px;
}

.appointment-status {
    padding: 5px 12px;
    border-radius: 20px;
    font-size: 0.85em;
    text-transform: uppercase;
}

.appointment-status.pending {
    background: #fff3cd;
    color: #856404;
}

.appointment-status.confirmed {
    background: #d1ecf1;
    color: #0c5460;
}

.appointment-status.completed {
    background: #d4edda;
    color: #155724;
}

.appointment-status.cancelled {
    background: #f8d7da;
    color: #721c24;
}

.no-data {
    padding: 20px;
    text-align: center;
    color: #666;
    border: 2px dashed #ddd;
    border-radius: 8px;
    background: #f8f9fa;
}
</style>
