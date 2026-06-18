<template>
    <div class="container">
        <div class="header">
            <h1>Календарь записей</h1>
            <div class="header-actions">
                <button class="btn btn-primary" @click="showNewAppointment = true">
                    + Новая запись
                </button>
                <div class="date-controls">
                    <button @click="changeMonth(-1)">&lt;</button>
                    <span>{{ currentMonth }}</span>
                    <button @click="changeMonth(1)">&gt;</button>
                </div>
            </div>
        </div>
        
        <!-- New Appointment Modal -->
        <div v-if="showNewAppointment" class="modal">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Новая запись</h2>
                    <button class="close-btn" @click="showNewAppointment = false">&times;</button>
                </div>
                <form @submit.prevent="createAppointment" class="appointment-form">
                    <div class="form-group">
                        <label>Клиент *</label>
                        <select v-model="newAppointment.clientId" required>
                            <option value="" disabled>Выберите клиента</option>
                            <option v-for="client in clients" :key="client.id" :value="client.id">
                                {{ client.full_name }}
                            </option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label>Дата и время *</label>
                        <input 
                            type="datetime-local" 
                            v-model="newAppointment.date" 
                            required
                            :min="minDate"
                        >
                    </div>
                    
                    <div class="form-group">
                        <label>Статус</label>
                        <select v-model="newAppointment.status">
                            <option value="pending">Ожидается</option>
                            <option value="confirmed">Подтверждено</option>
                            <option value="completed">Выполнено</option>
                            <option value="cancelled">Отменено</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label>Примечания</label>
                        <textarea 
                            v-model="newAppointment.notes" 
                            rows="3"
                            placeholder="Дополнительная информация..."
                        ></textarea>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn" @click="showNewAppointment = false">Отмена</button>
                        <button type="submit" class="btn btn-primary">Создать запись</button>
                    </div>
                </form>
            </div>
        </div>
        
        <!-- Edit Appointment Modal -->
        <div v-if="showEditAppointment" class="modal">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>{{ editingAppointment ? 'Редактирование записи' : 'Просмотр записи' }}</h2>
                    <button class="close-btn" @click="closeEditModal">&times;</button>
                </div>
                <div v-if="editingAppointment" class="appointment-details">
                    <div class="detail-row">
                        <span class="label">Клиент:</span>
                        <span class="value">{{ editingAppointment.full_name }}</span>
                    </div>
                    <div class="detail-row">
                        <span class="label">Телефон:</span>
                        <span class="value">{{ editingAppointment.phone }}</span>
                    </div>
                </div>
                
                <!-- Процедуры -->
                <div class="procedures-section" v-if="editingAppointment">
                    <h3>Процедуры</h3>
                    
                    <div class="visits-list">
                        <div v-if="visits.length === 0" class="no-visits">
                            Нет добавленных процедур
                        </div>
                        <div v-else>
                            <div v-for="visit in visits" :key="visit.id" class="visit-item">
                                <div class="visit-info">
                                    <div class="visit-name">{{ visit.procedure_type }}</div>
                                    <div class="visit-details">
                                        {{ formatPrice(visit.price) }} ₽ | {{ visit.duration_minutes }} мин
                                    </div>
                                </div>
                                <button class="btn btn-danger btn-small" @click="deleteVisit(visit.id)">
                                    🗑️
                                </button>
                            </div>
                        
                            <div class="procedures-total">
                                <div>
                                    <strong>Общее время:</strong> {{ getTotalDuration() }} мин 
                                    ({{ (getTotalDuration() / 60).toFixed(1) }} ч)
                                </div>
                                <div>
                                    <strong>Общая стоимость:</strong> {{ formatPrice(getTotalPrice()) }} ₽
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Фотографии -->
                <div class="photos-section" v-if="editingAppointment">
                    <h3>📸 Фотографии работы</h3>
                    
                    <div class="photos-grid" v-if="photos.length > 0">
                        <div v-for="(photo, index) in photos" :key="index" class="photo-item">
                            <img :src="photo" alt="Work photo" class="photo-preview" @click="openPhotoViewer(photo)">
                            <button class="btn btn-danger btn-small photo-delete" @click="deletePhoto(photo)">
                                🗑️
                            </button>
                        </div>
                    </div>
                    
                    <div class="photo-upload">
                        <input 
                            type="file" 
                            accept="image/*" 
                            multiple 
                            @change="handlePhotoChange"
                            id="photo-upload"
                            class="photo-input"
                        >
                        <label for="photo-upload" class="btn btn-secondary">
                            📷 Выбрать фото
                        </label>
                        
                        <div v-if="previewUrls.length > 0" class="preview-grid">
                            <div v-for="(url, index) in previewUrls" :key="index" class="preview-item">
                                <img :src="url" alt="Preview" class="preview-image">
                            </div>
                        </div>
                        
                        <button v-if="newPhotos.length > 0" class="btn btn-primary" @click="uploadPhotos">
                            Загрузить {{ newPhotos.length }} фото
                        </button>
                    </div>
                </div>
                
                <form @submit.prevent="saveAppointment" class="appointment-form" v-if="editingAppointment">
                    <div class="form-group">
                        <label>Клиент *</label>
                        <select v-model="editForm.clientId" required>
                            <option value="" disabled>Выберите клиента</option>
                            <option v-for="client in clients" :key="client.id" :value="client.id">
                                {{ client.full_name }}
                            </option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label>Дата и время *</label>
                        <input 
                            type="datetime-local" 
                            v-model="editForm.date" 
                            required
                        >
                    </div>
                    
                    <div class="form-group">
                        <label>Статус</label>
                        <select v-model="editForm.status">
                            <option value="pending">Ожидается</option>
                            <option value="confirmed">Подтверждено</option>
                            <option value="completed">Выполнено</option>
                            <option value="cancelled">Отменено</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label>Примечания</label>
                        <textarea 
                            v-model="editForm.notes" 
                            rows="3"
                            placeholder="Дополнительная информация..."
                        ></textarea>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn" @click="closeEditModal">Отмена</button>
                        <button type="submit" class="btn btn-primary">Сохранить</button>
                    </div>
                </form>
                
                <div class="appointment-actions-section" v-if="editingAppointment">
                    <button class="btn btn-success" @click="showVisitForm = true">
                        + Добавить процедуру
                    </button>
                </div>
            </div>
        </div>
        
        <!-- Add Visit Modal -->
        <div v-if="showVisitForm" class="modal">
            <div class="modal-content modal-content-large">
                <div class="modal-header">
                    <h2>Добавить процедуру</h2>
                    <button class="close-btn" @click="showVisitForm = false">&times;</button>
                </div>
                
                <!-- Выбор стандартной процедуры -->
                <div class="standard-procedure-section">
                    <h3>📋 Стандартная процедура</h3>
                    <div class="form-row">
                        <div class="form-group">
                            <label>Категория</label>
                            <select v-model="selectedCategory" @change="filterProcedures">
                                <option value="">Все категории</option>
                                <option v-for="cat in procedureCategories" :key="cat" :value="cat">
                                    {{ cat }}
                                </option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Процедура</label>
                            <select v-model="selectedProcedureId" @change="selectStandardProcedure">
                                <option value="">Выберите процедуру</option>
                                <option v-for="proc in filteredProcedures" :key="proc.id" :value="proc.id">
                                    {{ proc.name }} ({{ proc.duration_minutes }} мин, {{ formatPrice(proc.price) }} ₽)
                                </option>
                            </select>
                        </div>
                    </div>
                </div>
                
                <div class="divider">
                    <span>или вручную</span>
                </div>
                
                <form @submit.prevent="createVisit" class="appointment-form">
                    <div class="form-group">
                        <label>Тип процедуры *</label>
                        <input 
                            type="text" 
                            v-model="visitForm.procedureType" 
                            required
                            placeholder="Стрижка, окрашивание..."
                        >
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Время (мин)</label>
                            <input 
                                type="number" 
                                v-model="visitForm.durationMinutes" 
                                placeholder="30"
                                min="5"
                            >
                        </div>
                        <div class="form-group">
                            <label>Цена (₽)</label>
                            <input 
                                type="number" 
                                v-model="visitForm.price" 
                                placeholder="500"
                            >
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>Описание</label>
                        <textarea 
                            v-model="visitForm.description" 
                            rows="3"
                            placeholder="Подробное описание процедуры..."
                        ></textarea>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn" @click="showVisitForm = false">Отмена</button>
                        <button type="submit" class="btn btn-primary">Добавить</button>
                    </div>
                </form>
            </div>
        </div>
        
        <div class="calendar">
            <div class="calendar-header">
                <div class="day-name">Пн</div>
                <div class="day-name">Вт</div>
                <div class="day-name">Ср</div>
                <div class="day-name">Чт</div>
                <div class="day-name">Пт</div>
                <div class="day-name">Сб</div>
                <div class="day-name">Вс</div>
            </div>
            <div class="calendar-body">
                <div 
                    v-for="(day, index) in daysInMonth" 
                    :key="index"
                    class="calendar-day"
                    :class="{ 
                        'today': isToday(day), 
                        'empty': !day 
                    }"
                    @click="openDayView(day)"
                >
                    <div class="day-number">{{ day }}</div>
                    <div class="day-appointments">
                        <div 
                            v-for="appointment in getAppointmentsForDay(day)" 
                            :key="appointment.id"
                            class="appointment-badge"
                            :class="appointment.status"
                        >
                            {{ new Date(appointment.appointment_date).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) }}
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="appointments-list">
            <h2>Записи на {{ currentMonth }}</h2>
            <div class="appointment-item" v-for="appointment in monthAppointments" :key="appointment.id">
                <div class="appointment-date">{{ formatDate(appointment.appointment_date) }}</div>
                <div class="appointment-client">{{ appointment.full_name }}</div>
                <div class="appointment-status" :class="appointment.status">
                    {{ getStatusText(appointment.status) }}
                </div>
                <div class="appointment-actions">
                    <button class="btn btn-primary" @click="viewAppointment(appointment.id)">Просмотр</button>
                    <button class="btn btn-danger" @click="deleteAppointment(appointment.id)">Удалить</button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';

const router = useRouter();

const currentDate = ref(new Date());
const appointments = ref([]);
const clients = ref([]);
const showNewAppointment = ref(false);
const showEditAppointment = ref(false);
const showVisitForm = ref(false);
const editingAppointment = ref(null);
const visits = ref([]);
const procedures = ref([]);
const procedureCategories = ref([]);
const selectedCategory = ref('');
const selectedProcedureId = ref('');
const filteredProcedures = ref([]);
const photos = ref([]);
const newPhotos = ref([]);
const previewUrls = ref([]);
const minDate = computed(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
});

const newAppointment = ref({
    clientId: '',
    date: '',
    status: 'pending',
    notes: ''
});

const editForm = ref({
    clientId: '',
    date: '',
    status: 'pending',
    notes: ''
});

const visitForm = ref({
    procedureType: '',
    description: '',
    price: null,
    durationMinutes: null
});

const currentMonth = computed(() => {
    return currentDate.value.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
});

const daysInMonth = computed(() => {
    const year = currentDate.value.getFullYear();
    const month = currentDate.value.getMonth();
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysCount = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    
    // Empty days before first day of month
    for (let i = 0; i < firstDay; i++) {
        days.push(null);
    }
    
    // Days of month
    for (let day = 1; day <= daysCount; day++) {
        days.push(day);
    }
    
    return days;
});

const monthAppointments = computed(() => {
    const year = currentDate.value.getFullYear();
    const month = currentDate.value.getMonth();
    
    return appointments.value.filter(app => {
        const appDate = new Date(app.appointment_date);
        return appDate.getFullYear() === year && appDate.getMonth() === month;
    });
});

onMounted(async () => {
    await Promise.all([loadAppointments(), loadClients(), loadProcedures()]);
});

const loadProcedures = async () => {
    try {
        const response = await axios.get('/procedures');
        procedures.value = response.data;
        
        // Get unique categories
        const categories = [...new Set(procedures.value.map(p => p.category))];
        procedureCategories.value = categories.sort();
    } catch (error) {
        console.error('Error loading procedures:', error);
    }
};

const filterProcedures = () => {
    if (selectedCategory.value) {
        filteredProcedures.value = procedures.value.filter(p => p.category === selectedCategory.value);
    } else {
        filteredProcedures.value = procedures.value;
    }
    selectedProcedureId.value = '';
};

const selectStandardProcedure = () => {
    if (selectedProcedureId.value) {
        const procedure = procedures.value.find(p => p.id === parseInt(selectedProcedureId.value));
        if (procedure) {
            visitForm.value.procedureType = procedure.name;
            visitForm.value.price = procedure.price;
            visitForm.value.durationMinutes = procedure.duration_minutes;
            visitForm.value.description = procedure.description || '';
        }
    }
};

const loadClients = async () => {
    try {
        const response = await axios.get('/clients');
        clients.value = response.data;
    } catch (error) {
        console.error('Error loading clients:', error);
    }
};

const createAppointment = async () => {
    try {
        // Проверяем конфликты времени (для новой записи ID = null)
        const totalDuration = 30; // По умолчанию 30 минут для новой записи
        const conflicts = checkTimeConflict(null, newAppointment.value.date, totalDuration);
        
        // Блокируем сохранение при жёстком конфликте
        const hardConflicts = conflicts.filter(c => c.type === 'hard');
        if (hardConflicts.length > 0) {
            const conflictMsg = hardConflicts.map(c => 
                `${c.appointment.full_name} (${formatDate(c.appointment.appointment_date)})`
            ).join(', ');
            alert(`⛔ Нельзя сохранить: пересечение с подтверждёнными записями:\n${conflictMsg}`);
            return;
        }
        
        // Предупреждаем о мягком конфликте
        const softConflicts = conflicts.filter(c => c.type === 'soft');
        if (softConflicts.length > 0) {
            const conflictMsg = softConflicts.map(c => 
                `${c.appointment.full_name} (${formatDate(c.appointment.appointment_date)})`
            ).join(', ');
            if (!confirm(`⚠️ Пересечение с неподтверждёнными записями:\n${conflictMsg}\n\nПродолжить?`)) {
                return;
            }
        }
        
        const appointmentData = {
            clientId: parseInt(newAppointment.value.clientId),
            appointmentDate: newAppointment.value.date,
            status: newAppointment.value.status,
            notes: newAppointment.value.notes
        };
        
        await axios.post('/appointments', appointmentData);
        showNewAppointment.value = false;
        await loadAppointments();
        alert('Запись успешно создана!');
    } catch (error) {
        console.error('Error creating appointment:', error);
        alert('Ошибка при создании записи');
    }
};

const loadAppointments = async () => {
    try {
        const response = await axios.get('/appointments');
        appointments.value = response.data;
    } catch (error) {
        console.error('Error loading appointments:', error);
    }
};

const changeMonth = (direction) => {
    currentDate.value.setMonth(currentDate.value.getMonth() + direction);
};

const isToday = (day) => {
    if (!day) return false;
    const today = new Date();
    return day === today.getDate() &&
           currentDate.value.getMonth() === today.getMonth() &&
           currentDate.value.getFullYear() === today.getFullYear();
};

const getAppointmentsForDay = (day) => {
    if (!day) return [];
    
    const year = currentDate.value.getFullYear();
    const month = currentDate.value.getMonth();
    
    return appointments.value.filter(app => {
        const appDate = new Date(app.appointment_date);
        return appDate.getDate() === day &&
               appDate.getMonth() === month &&
               appDate.getFullYear() === year;
    });
};

const openDayView = (day) => {
    if (!day) return;
    
    const year = currentDate.value.getFullYear();
    const month = String(currentDate.value.getMonth() + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    const date = `${year}-${month}-${dayStr}`;
    
    router.push(`/day/${date}`);
};

const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
};

const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', { 
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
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

const checkTimeConflict = (appointmentId, newDateTime, totalDuration) => {
    const newDate = new Date(newDateTime);
    const newEndTime = new Date(newDate.getTime() + totalDuration * 60000);
    
    const conflicts = [];
    
    appointments.value.forEach(apt => {
        // Исключаем текущую запись
        if (apt.id === appointmentId) return;
        
        // Исключаем отменённые
        if (apt.status === 'cancelled') return;
        
        const aptDate = new Date(apt.appointment_date);
        const aptDuration = apt.totalDuration || 30;
        const aptEndTime = new Date(aptDate.getTime() + aptDuration * 60000);
        
        // Проверяем пересечение
        const hasOverlap = (newDate < aptEndTime && newEndTime > aptDate);
        
        if (hasOverlap) {
            // Если другая запись подтверждена - всегда конфликт
            if (apt.status === 'confirmed' || apt.status === 'completed') {
                conflicts.push({
                    appointment: apt,
                    type: 'hard'
                });
            }
            // Если другая запись неподтверждена - мягкий конфликт
            else if (apt.status === 'pending') {
                conflicts.push({
                    appointment: apt,
                    type: 'soft'
                });
            }
        }
    });
    
    return conflicts;
};

// Форматирование даты для datetime-local input (локальное время)
const formatDateForInput = (dateString) => {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const loadVisits = async () => {
    try {
        const response = await axios.get(`/appointments/${editingAppointment.value.id}/visits`);
        visits.value = response.data || [];
    } catch (error) {
        console.error('Error loading visits:', error);
        visits.value = [];
    }
};

const getTotalDuration = () => {
    return visits.value.reduce((sum, v) => sum + (parseInt(v.duration_minutes) || 0), 0);
};

const getTotalPrice = () => {
    return visits.value.reduce((sum, v) => sum + (parseFloat(v.price) || 0), 0);
};

const deleteVisit = async (visitId) => {
    if (!confirm('Вы уверены, что хотите удалить процедуру?')) return;
    
    try {
        await axios.delete(`/visits/${visitId}`);
        await loadVisits();
    } catch (error) {
        console.error('Error deleting visit:', error);
        alert('Ошибка при удалении процедуры');
    }
};

const viewAppointment = async (id) => {
    try {
        const response = await axios.get(`/appointments/${id}`);
        const appointment = response.data;
        
        editingAppointment.value = appointment;
        editForm.value = {
            clientId: appointment.client_id,
            date: formatDateForInput(appointment.appointment_date),
            status: appointment.status,
            notes: appointment.notes || ''
        };
        
        // Загрузка процедур
        await loadVisits();
        
        // Загрузка фото (бэкенд теперь возвращает готовый массив URL)
        photos.value = appointment.photos || [];
        newPhotos.value = [];
        previewUrls.value = [];
        
        showEditAppointment.value = true;
    } catch (error) {
        console.error('Error loading appointment:', error);
        alert('Ошибка при загрузке записи');
    }
};

const closeEditModal = () => {
    showEditAppointment.value = false;
    editingAppointment.value = null;
    showVisitForm.value = false;
    visits.value = [];
    selectedCategory.value = '';
    selectedProcedureId.value = '';
    filteredProcedures.value = [];
    photos.value = [];
    newPhotos.value = [];
    previewUrls.value = [];
};

const handlePhotoChange = (event) => {
    const files = Array.from(event.target.files);
    newPhotos.value = files;
    
    // Создаем preview URL для новых фото
    previewUrls.value = files.map(file => URL.createObjectURL(file));
};

const uploadPhotos = async () => {
    if (newPhotos.value.length === 0) return;
    
    try {
        const formData = new FormData();
        newPhotos.value.forEach(file => {
            formData.append('photos', file);
        });
        
        await axios.post(`/appointments/${editingAppointment.value.id}/photos`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        
        // Обновляем список фото (бэкенд возвращает готовый массив URL)
        const response = await axios.get(`/appointments/${editingAppointment.value.id}`);
        photos.value = response.data.photos || [];
        newPhotos.value = [];
        previewUrls.value = [];
        
        alert('Фото успешно загружены!');
    } catch (error) {
        console.error('Error uploading photos:', error);
        alert('Ошибка при загрузке фото');
    }
};

const deletePhoto = async (photoPath) => {
    if (!confirm('Удалить это фото?')) return;
    
    try {
        const photoName = photoPath.split('/').pop();
        await axios.delete(`/appointments/${editingAppointment.value.id}/photos/${photoName}`);
        
        // Обновляем список фото (бэкенд возвращает готовый массив URL)
        const response = await axios.get(`/appointments/${editingAppointment.value.id}`);
        photos.value = response.data.photos || [];
        
        alert('Фото удалено');
    } catch (error) {
        console.error('Error deleting photo:', error);
        alert('Ошибка при удалении фото');
    }
};

const saveAppointment = async () => {
    try {
        // Проверяем конфликты времени
        const totalDuration = getTotalDuration() || 30;
        const conflicts = checkTimeConflict(editingAppointment.value.id, editForm.value.date, totalDuration);
        
        // Блокируем сохранение при жёстком конфликте
        const hardConflicts = conflicts.filter(c => c.type === 'hard');
        if (hardConflicts.length > 0) {
            const conflictMsg = hardConflicts.map(c => 
                `${c.appointment.full_name} (${formatDate(c.appointment.appointment_date)})`
            ).join(', ');
            alert(`⛔ Нельзя сохранить: пересечение с подтверждёнными записями:\n${conflictMsg}`);
            return;
        }
        
        // Предупреждаем о мягком конфликте
        const softConflicts = conflicts.filter(c => c.type === 'soft');
        if (softConflicts.length > 0) {
            const conflictMsg = softConflicts.map(c => 
                `${c.appointment.full_name} (${formatDate(c.appointment.appointment_date)})`
            ).join(', ');
            if (!confirm(`⚠️ Пересечение с неподтверждёнными записями:\n${conflictMsg}\n\nПродолжить?`)) {
                return;
            }
        }
        
        const appointmentData = {
            clientId: parseInt(editForm.value.clientId),
            appointmentDate: editForm.value.date,
            status: editForm.value.status,
            notes: editForm.value.notes
        };
        
        await axios.put(`/appointments/${editingAppointment.value.id}`, appointmentData);
        showEditAppointment.value = false;
        editingAppointment.value = null;
        await loadAppointments();
        alert('Запись успешно обновлена!');
    } catch (error) {
        console.error('Error saving appointment:', error);
        alert('Ошибка при сохранении записи');
    }
};

const createVisit = async () => {
    try {
        const visitData = {
            appointmentId: editingAppointment.value.id,
            procedureType: visitForm.value.procedureType,
            description: visitForm.value.description,
            price: visitForm.value.price ? parseFloat(visitForm.value.price) : null,
            durationMinutes: visitForm.value.durationMinutes ? parseInt(visitForm.value.durationMinutes) : null
        };
        
        await axios.post('/visits', visitData);
        showVisitForm.value = false;
        
        // Сброс формы и выбранных значений
        visitForm.value = {
            procedureType: '',
            description: '',
            price: null,
            durationMinutes: null
        };
        selectedCategory.value = '';
        selectedProcedureId.value = '';
        filteredProcedures.value = [];
        
        // Обновление списка процедур
        await loadVisits();
        
        alert('Процедура успешно добавлена!');
    } catch (error) {
        console.error('Error creating visit:', error);
        alert('Ошибка при добавлении процедуры');
    }
};

const openPhotoViewer = (photo) => {
    window.open(photo, '_blank');
};

const deleteAppointment = async (id) => {
    if (!confirm('Вы уверены, что хотите удалить запись?')) return;
    
    try {
        await axios.delete(`/appointments/${id}`);
        await loadAppointments();
    } catch (error) {
        console.error('Error deleting appointment:', error);
        alert('Ошибка при удалении записи');
    }
};
</script>

<style scoped>
.container {
    padding: 20px;
}

.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 30px;
}

.header-actions {
    display: flex;
    align-items: center;
    gap: 20px;
}

.header h1 {
    font-size: 1.8em;
    color: #333;
}

.date-controls {
    display: flex;
    align-items: center;
    gap: 10px;
}

.date-controls button {
    background: #667eea;
    color: white;
    border: none;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    cursor: pointer;
    font-size: 1.2em;
}

.date-controls span {
    font-size: 1.2em;
    color: #333;
    min-width: 150px;
    text-align: center;
}

.calendar {
    background: white;
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 30px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.calendar-header {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    text-align: center;
    margin-bottom: 10px;
}

.day-name {
    font-weight: 600;
    color: #666;
    padding: 10px;
}

.calendar-body {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 5px;
}

.calendar-day {
    background: #f8f9fa;
    border-radius: 8px;
    min-height: 80px;
    padding: 5px;
    cursor: pointer;
    transition: all 0.3s;
}

.calendar-day:hover {
    background: #e9ecef;
    transform: scale(1.05);
    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
}

.calendar-day.today {
    border: 2px solid #667eea;
    background: #f0f3ff;
}

.calendar-day.empty {
    background: transparent;
}

.day-number {
    font-weight: 600;
    color: #333;
    margin-bottom: 5px;
}

.day-appointments {
    display: flex;
    flex-direction: column;
    gap: 3px;
}

.appointment-badge {
    padding: 3px 8px;
    border-radius: 12px;
    font-size: 0.75em;
    text-align: center;
    white-space: nowrap;
}

.appointment-badge.pending {
    background: #fff3cd;
    color: #856404;
}

.appointment-badge.confirmed {
    background: #d1ecf1;
    color: #0c5460;
}

.appointment-badge.completed {
    background: #d4edda;
    color: #155724;
}

.appointment-badge.cancelled {
    background: #f8d7da;
    color: #721c24;
}

.appointments-list {
    background: white;
    border-radius: 12px;
    padding: 20px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.appointments-list h2 {
    margin-bottom: 20px;
    color: #333;
}

.appointment-item {
    padding: 15px;
    border-bottom: 1px solid #eee;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 15px;
}

.appointment-date {
    font-weight: 600;
    color: #667eea;
    min-width: 120px;
}

.appointment-client {
    flex: 1;
    color: #333;
    font-weight: 500;
}

.appointment-status {
    padding: 5px 12px;
    border-radius: 12px;
    font-size: 0.8em;
    text-transform: uppercase;
    font-weight: 600;
    min-width: 110px;
    text-align: center;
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

.appointment-actions {
    display: flex;
    gap: 10px;
}

.appointment-item:last-child {
    border-bottom: none;
}

.appointment-details {
    padding: 15px;
    background: #f8f9fa;
    border-radius: 8px;
    margin-bottom: 20px;
}

.detail-row {
    display: flex;
    justify-content: space-between;
    margin-bottom: 10px;
}

.detail-row:last-child {
    margin-bottom: 0;
}

.detail-row .label {
    font-weight: 600;
    color: #666;
}

.detail-row .value {
    color: #333;
}

.appointment-actions-section {
    margin-top: 20px;
    padding-top: 20px;
    border-top: 1px solid #e0e0e0;
}

.btn-success {
    background: linear-gradient(135deg, #28a745 0%, #218838 100%);
    color: white;
    width: 100%;
}

.btn-success:hover {
    transform: translateY(-2px);
    box-shadow: 0 5px 20px rgba(40, 167, 69, 0.4);
}

.btn-small {
    padding: 6px 12px;
    font-size: 0.85em;
}

/* Visits Section Styles */
.procedures-section {
    margin: 20px 0;
    padding: 15px;
    background: #f8f9fa;
    border-radius: 8px;
}

.procedures-section h3 {
    margin: 0 0 15px 0;
    color: #333;
    font-size: 1.1em;
}

.no-visits {
    text-align: center;
    color: #666;
    padding: 20px;
    font-style: italic;
}

.visit-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px;
    background: white;
    border-radius: 6px;
    margin-bottom: 8px;
    border: 1px solid #e0e0e0;
}

.visit-info {
    flex: 1;
}

.visit-name {
    font-weight: 600;
    color: #333;
    margin-bottom: 3px;
}

.visit-details {
    font-size: 0.85em;
    color: #666;
}

.procedures-total {
    margin-top: 15px;
    padding-top: 15px;
    border-top: 2px solid #ddd;
    display: flex;
    justify-content: space-between;
    font-size: 1.1em;
}

/* Photos Section */
.photos-section {
    margin: 20px 0;
    padding: 15px;
    background: #f8f9fa;
    border-radius: 8px;
}

.photos-section h3 {
    margin: 0 0 15px 0;
    color: #333;
}

.photos-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
    gap: 10px;
    margin-bottom: 15px;
}

.photo-item {
    position: relative;
    aspect-ratio: 1;
    border-radius: 8px;
    overflow: hidden;
    cursor: pointer;
}

.photo-preview {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.3s;
}

.photo-preview:hover {
    transform: scale(1.1);
}

.photo-delete {
    position: absolute;
    top: 5px;
    right: 5px;
    padding: 5px 8px;
    font-size: 0.8em;
    opacity: 0;
    transition: opacity 0.3s;
}

.photo-item:hover .photo-delete {
    opacity: 1;
}

.photo-upload {
    display: flex;
    flex-direction: column;
    gap: 10px;
    align-items: center;
}

.photo-input {
    display: none;
}

.preview-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
    gap: 8px;
    width: 100%;
}

.preview-item {
    aspect-ratio: 1;
    border-radius: 6px;
    overflow: hidden;
}

.preview-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.visits-list {
    max-height: 300px;
    overflow-y: auto;
}

.visit-card {
    background: white;
    padding: 12px;
    border-radius: 6px;
    margin-bottom: 10px;
    border-left: 3px solid #667eea;
}

.visit-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
}

.visit-title {
    flex: 1;
}

.btn-delete {
    background: #dc3545;
    color: white;
    border: none;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    cursor: pointer;
    font-size: 1.2em;
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.3s;
}

.btn-delete:hover {
    background: #c82333;
    transform: scale(1.1);
}

.btn-delete {
    background: #dc3545;
    color: white;
    border: none;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    cursor: pointer;
    font-size: 1.2em;
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.3s;
}

.btn-delete:hover {
    background: #c82333;
    transform: scale(1.1);
}

.visit-description {
    color: #666;
    font-size: 0.9em;
    margin-bottom: 8px;
}

.visit-footer {
    display: flex;
    justify-content: flex-end;
}

.visit-price {
    font-weight: 600;
    color: #28a745;
    font-size: 1.1em;
}

.visit-total {
    margin-top: 15px;
    padding-top: 15px;
    border-top: 2px solid #dee2e6;
    text-align: right;
    font-size: 1.2em;
    color: #333;
}

/* Form Styles */
.appointment-form {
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
.form-group select,
.form-group textarea {
    width: 100%;
    padding: 10px;
    border: 2px solid #e0e0e0;
    border-radius: 8px;
    font-size: 1em;
    transition: border-color 0.3s;
}

.form-group input:focus,
.form-group select:focus,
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
    max-width: 600px;
    max-height: 90vh;
    overflow-y: auto;
}

.modal-content-large {
    max-width: 700px;
}

.standard-procedure-section {
    padding: 20px;
    background: #f0f3ff;
    border-bottom: 1px solid #e0e0e0;
}

.standard-procedure-section h3 {
    margin: 0 0 15px 0;
    color: #667eea;
    font-size: 1.1em;
}

.divider {
    display: flex;
    align-items: center;
    text-align: center;
    padding: 15px 20px;
    background: #f8f9fa;
}

.divider::before,
.divider::after {
    content: '';
    flex: 1;
    border-bottom: 1px solid #dee2e6;
}

.divider span {
    padding: 0 10px;
    color: #666;
    font-style: italic;
}

.visit-meta {
    margin-bottom: 8px;
}

.visit-duration {
    color: #17a2b8;
    font-size: 0.9em;
    font-weight: 600;
}

.visit-totals {
    margin-top: 15px;
    padding-top: 15px;
    border-top: 2px solid #dee2e6;
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 15px;
}

.total-item {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    font-size: 1.1em;
}

.total-item span {
    color: #333;
}

.form-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 15px;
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

/* Mobile Responsive Styles */
@media (max-width: 768px) {
    .container {
        padding: 10px;
    }
    
    .header {
        flex-direction: column;
        align-items: flex-start;
        gap: 15px;
    }
    
    .header-actions {
        width: 100%;
        flex-direction: column;
        align-items: stretch;
        gap: 10px;
    }
    
    .header h1 {
        font-size: 1.4em;
    }
    
    .btn-primary {
        width: 100%;
        padding: 12px 20px;
    }
    
    .date-controls {
        justify-content: center;
    }
    
    .date-controls span {
        min-width: 120px;
        font-size: 1em;
    }
    
    .date-controls button {
        width: 32px;
        height: 32px;
    }
    
    .calendar {
        padding: 10px;
    }
    
    .calendar-day {
        min-height: 60px;
        padding: 3px;
    }
    
    .day-number {
        font-size: 0.9em;
    }
    
    .appointment-badge {
        font-size: 0.65em;
        padding: 2px 5px;
    }
    
    .appointments-list {
        padding: 15px;
    }
    
    .appointment-item {
        flex-wrap: wrap;
        gap: 10px;
    }
    
    .appointment-date {
        min-width: 100%;
        order: 1;
    }
    
    .appointment-client {
        min-width: 100%;
        order: 2;
    }
    
    .appointment-status {
        order: 3;
        min-width: auto;
    }
    
    .appointment-actions {
        width: 100%;
        order: 4;
        justify-content: flex-end;
    }
    
    .appointment-actions .btn {
        padding: 8px 15px;
        font-size: 0.85em;
    }
    
    .modal-content {
        width: 95%;
        max-height: 95vh;
        padding: 15px;
    }
    
    .modal-header h2 {
        font-size: 1.2em;
    }
    
    .form-row {
        grid-template-columns: 1fr;
    }
    
    .procedures-total {
        flex-direction: column;
        gap: 10px;
    }
    
    .photos-grid {
        grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
    }
    
    .preview-grid {
        grid-template-columns: repeat(auto-fill, minmax(60px, 1fr));
    }
}

@media (max-width: 480px) {
    .header h1 {
        font-size: 1.2em;
    }
    
    .calendar-day {
        min-height: 50px;
    }
    
    .day-number {
        font-size: 0.8em;
    }
    
    .appointment-badge {
        font-size: 0.6em;
    }
    
    .modal-content {
        padding: 10px;
    }
    
    .btn {
        padding: 10px 15px;
        font-size: 0.9em;
    }
}
</style>
