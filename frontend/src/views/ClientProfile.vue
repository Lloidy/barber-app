<template>
    <div class="container">
        <div class="client-profile">
            <div class="client-info">
                <h1>{{ client.full_name }}</h1>
                <div class="client-details">
                    <div class="detail-item">
                        <span class="label">Телефон:</span>
                        <span class="value">{{ client.phone }}</span>
                    </div>
                    <div v-if="client.email" class="detail-item">
                        <span class="label">Email:</span>
                        <span class="value">{{ client.email }}</span>
                    </div>
                    <div v-if="client.address" class="detail-item">
                        <span class="label">Адрес:</span>
                        <span class="value">{{ client.address }}</span>
                    </div>
                </div>
            </div>
            
            <div class="client-actions">
                <button class="btn btn-primary" @click="showEditForm = true">Редактировать</button>
                <button class="btn btn-primary" @click="newAppointment">Новая запись</button>
            </div>
        </div>
        
        <div class="visits-section">
            <h2>История визитов</h2>
            <div v-if="groupedVisits.length === 0" class="no-data">
                <p>У клиента нет записей</p>
            </div>
            <div v-for="appointment in groupedVisits" :key="appointment.id" class="visit-card">
                <div class="visit-header">
                    <div class="visit-date">{{ formatDate(appointment.appointment_date) }}</div>
                    <div class="visit-status" :class="appointment.status">
                        {{ getStatusText(appointment.status) }}
                    </div>
                </div>
                
                <div class="visit-procedures">
                    <div v-for="(procedure, idx) in appointment.procedures" :key="idx" class="procedure-item">
                        <h4>{{ procedure.procedure_type }}</h4>
                        <p v-if="procedure.description">{{ procedure.description }}</p>
                        <p v-if="procedure.price !== null && procedure.price !== '' && procedure.price > 0">
                            Цена: {{ formatPrice(procedure.price) }} ₽
                        </p>
                    </div>
                </div>
                
                <!-- Фотографии -->
                <div v-if="appointment.photos && appointment.photos.length > 0" class="visit-photos">
                    <h4>📸 Фото работ:</h4>
                    <div class="photos-grid">
                        <div v-for="(photo, index) in appointment.photos" :key="index" class="photo-item">
                            <img :src="photo" alt="Work photo" class="photo-preview" @click="openPhoto(photo)">
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Edit Form Modal -->
        <div v-if="showEditForm" class="modal">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Редактирование клиента</h2>
                    <button class="close-btn" @click="showEditForm = false">&times;</button>
                </div>
                <form @submit.prevent="saveClient" class="client-form">
                    <div class="form-group">
                        <label>ФИО</label>
                        <input type="text" v-model="editForm.fullName">
                    </div>
                    <div class="form-group">
                        <label>Телефон</label>
                        <input type="tel" v-model="editForm.phone">
                    </div>
                    <div class="form-group">
                        <label>Email</label>
                        <input type="email" v-model="editForm.email">
                    </div>
                    <div class="form-group">
                        <label>Адрес</label>
                        <input type="text" v-model="editForm.address">
                    </div>
                    <div class="form-group">
                        <label>Примечания</label>
                        <textarea v-model="editForm.notes" rows="3"></textarea>
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn" @click="showEditForm = false">Отмена</button>
                        <button type="submit" class="btn btn-primary">Сохранить</button>
                    </div>
                </form>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import axios from 'axios';

const route = useRoute();
const router = useRouter();
const clientId = route.params.id;

const client = ref({});
const visits = ref([]);
const showEditForm = ref(false);
const editForm = ref({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    notes: ''
});

onMounted(async () => {
    await loadClient();
    await loadVisits();
});

const loadClient = async () => {
    try {
        const response = await axios.get(`/clients/${clientId}`);
        client.value = response.data;
        editForm.value = {
            fullName: response.data.full_name,
            phone: response.data.phone,
            email: response.data.email || '',
            address: response.data.address || '',
            notes: response.data.notes || ''
        };
    } catch (error) {
        console.error('Error loading client:', error);
    }
};

const loadVisits = async () => {
    try {
        const response = await axios.get(`/clients/${clientId}/visits`);
        visits.value = response.data;
    } catch (error) {
        console.error('Error loading visits:', error);
        visits.value = [];
    }
};

// Группируем визиты по записям
const groupedVisits = computed(() => {
    const grouped = {};
    
    visits.value.forEach(visit => {
        const aptId = visit.appointment_id;
        
        if (!grouped[aptId]) {
            grouped[aptId] = {
                id: aptId,
                appointment_date: visit.appointment_date,
                status: visit.status,
                photos: visit.photos || [],
                procedures: []
            };
        }
        
        // Добавляем процедуру в запись
        grouped[aptId].procedures.push({
            procedure_type: visit.procedure_type,
            description: visit.description,
            price: visit.price,
            duration_minutes: visit.duration_minutes
        });
    });
    
    // Преобразуем объект в массив и сортируем по дате
    return Object.values(grouped).sort((a, b) => 
        new Date(b.appointment_date) - new Date(a.appointment_date)
    );
});

const saveClient = async () => {
    try {
        await axios.put(`/clients/${clientId}`, editForm.value);
        showEditForm.value = false;
        await loadClient();
        alert('Клиент успешно обновлен');
    } catch (error) {
        console.error('Error saving client:', error);
        alert('Ошибка при сохранении');
    }
};

const formatDate = (dateString) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    }).format(date);
};

const formatPrice = (price) => {
    return new Intl.NumberFormat('ru-RU').format(price);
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

const newAppointment = () => {
    // Navigate to appointments page with client pre-selected
    router.push({
        path: '/appointments',
        query: { clientId: clientId }
    });
};

const openPhoto = (photo) => {
    window.open(photo, '_blank');
};
</script>

<style scoped>
.container {
    padding: 20px;
}

.client-profile {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    background: white;
    padding: 30px;
    border-radius: 12px;
    margin-bottom: 30px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.client-info h1 {
    font-size: 2em;
    color: #333;
    margin-bottom: 20px;
}

.client-details {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.detail-item {
    display: flex;
    gap: 10px;
}

.detail-item .label {
    font-weight: 600;
    color: #666;
    min-width: 100px;
}

.client-actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.visits-section {
    background: white;
    padding: 30px;
    border-radius: 12px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.visits-section h2 {
    margin-bottom: 20px;
    color: #333;
}

.visit-card {
    background: #f8f9fa;
    padding: 20px;
    border-radius: 12px;
    margin-bottom: 15px;
}

.visit-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 15px;
    padding-bottom: 10px;
    border-bottom: 2px solid #e0e0e0;
}

.visit-date {
    font-size: 1.1em;
    color: #333;
}

.visit-status {
    padding: 5px 15px;
    border-radius: 20px;
    font-size: 0.85em;
    text-transform: uppercase;
}

.visit-status.pending {
    background: #fff3cd;
    color: #856404;
}

.visit-status.confirmed {
    background: #d1ecf1;
    color: #0c5460;
}

.visit-status.completed {
    background: #d4edda;
    color: #155724;
}

.visit-status.cancelled {
    background: #f8d7da;
    color: #721c24;
}

.visit-procedures {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.procedure-item {
    background: white;
    padding: 15px;
    border-radius: 8px;
}

.procedure-item h4 {
    color: #667eea;
    margin-bottom: 5px;
}

.procedure-item p {
    color: #666;
    margin: 5px 0;
    font-size: 0.95em;
}

/* Modal Styles */
.modal {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
}

.modal-content {
    background: white;
    border-radius: 16px;
    width: 90%;
    max-width: 500px;
    max-height: 90vh;
    overflow-y: auto;
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px;
    border-bottom: 1px solid #e0e0e0;
}

.modal-header h2 {
    font-size: 1.4em;
    color: #333;
}

.close-btn {
    background: none;
    border: none;
    font-size: 1.5em;
    cursor: pointer;
    color: #999;
}

.client-form {
    padding: 20px;
}

.form-group {
    margin-bottom: 15px;
}

.form-group label {
    display: block;
    margin-bottom: 5px;
    font-weight: 500;
    color: #333;
}

.form-group input,
.form-group textarea {
    width: 100%;
    padding: 10px;
    border: 2px solid #e0e0e0;
    border-radius: 8px;
    font-size: 1em;
    transition: border-color 0.3s;
}

.form-group input:focus,
.form-group textarea:focus {
    border-color: #667eea;
    outline: none;
}

.form-group textarea {
    resize: vertical;
}

.form-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 20px;
}

.btn {
    padding: 10px 20px;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    font-size: 1em;
    transition: all 0.3s;
}

.btn-primary {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
}

.btn-primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 5px 20px rgba(102, 126, 234, 0.4);
}

.no-data {
    text-align: center;
    padding: 40px;
    color: #666;
}

.visit-photos {
    margin-top: 15px;
    padding-top: 15px;
    border-top: 1px solid #e0e0e0;
}

.visit-photos h4 {
    color: #666;
    margin-bottom: 10px;
    font-size: 0.95em;
}

.visit-photos .photos-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
    gap: 8px;
}

.visit-photos .photo-item {
    aspect-ratio: 1;
    border-radius: 6px;
    overflow: hidden;
    cursor: pointer;
}

.visit-photos .photo-preview {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.3s;
}

.visit-photos .photo-preview:hover {
    transform: scale(1.1);
}
</style>
