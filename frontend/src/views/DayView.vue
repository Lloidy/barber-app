<template>
    <div class="container">
        <div class="header">
            <button class="btn btn-back" @click="goBack">← Назад к календарю</button>
            <h1>{{ formatDayTitle(selectedDate) }}</h1>
        </div>
        
        <!-- Почасовой график -->
        <div class="hourly-schedule-section">
            <h2>📊 График дня</h2>
            <div class="schedule-timeline">
                <div 
                    v-for="slot in timeSlots" 
                    :key="slot.time"
                    class="time-slot"
                    :class="getSlotClass(slot)"
                    @click="handleSlotClick(slot)"
                >
                    <div class="time-slot-label">{{ slot.time }}</div>
                    <div class="time-slot-content">
                        <div v-if="slot.isFree" class="free-slot-content">
                        </div>
                        <div v-else class="busy-slot-content">
                            <div 
                                v-for="apt in slot.appointments" 
                                :key="apt.id"
                                class="slot-appointment"
                                :class="apt.status"
                                @click.stop="viewAppointment(apt)"
                            >
                                <div class="apt-info">
                                    <div class="apt-client">{{ apt.full_name }}</div>
                                    <div class="apt-duration" v-if="apt.totalDuration">
                                        ⏱️ {{ apt.totalDuration }} мин
                                    </div>
                                </div>
                                <div class="apt-status" :class="apt.status">
                                    {{ getStatusText(apt.status) }}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Modal New Appointment -->
        <div v-if="showNewAppointment" class="modal">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Новая запись</h2>
                    <button class="close-btn" @click="closeNewAppointment">&times;</button>
                </div>
                
                <div class="form-group">
                    <label>Клиент</label>
                    <select v-model="newAppointment.clientId" class="form-control">
                        <option value="">Выберите клиента</option>
                        <option v-for="client in clients" :key="client.id" :value="client.id">
                            {{ client.full_name }} - {{ client.phone }}
                        </option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label>Дата и время</label>
                    <input type="datetime-local" v-model="newAppointment.date" class="form-control">
                </div>
                
                <div class="form-group">
                    <label>Статус</label>
                    <select v-model="newAppointment.status" class="form-control">
                        <option value="pending">Ожидается</option>
                        <option value="confirmed">Подтверждено</option>
                        <option value="completed">Выполнено</option>
                        <option value="cancelled">Отменено</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label>Заметки</label>
                    <textarea v-model="newAppointment.notes" class="form-control" rows="3"></textarea>
                </div>
                
                <div class="modal-actions">
                    <button class="btn btn-secondary" @click="closeNewAppointment">Отмена</button>
                    <button class="btn btn-primary" @click="saveNewAppointment">Создать</button>
                </div>
            </div>
        </div>
        
        <!-- Modal Edit Appointment -->
        <div v-if="showEditAppointment" class="modal">
            <div class="modal-content modal-content-large">
                <div class="modal-header">
                    <h2>Редактирование записи</h2>
                    <button class="close-btn" @click="closeEditAppointment">&times;</button>
                </div>
                
                <div class="form-group">
                    <label>Клиент</label>
                    <select v-model="editForm.clientId" class="form-control">
                        <option value="">Выберите клиента</option>
                        <option v-for="client in clients" :key="client.id" :value="client.id">
                            {{ client.full_name }} - {{ client.phone }}
                        </option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label>Дата и время</label>
                    <input type="datetime-local" v-model="editForm.date" class="form-control">
                </div>
                
                <div class="form-group">
                    <label>Статус</label>
                    <select v-model="editForm.status" class="form-control">
                        <option value="pending">Ожидается</option>
                        <option value="confirmed">Подтверждено</option>
                        <option value="completed">Выполнено</option>
                        <option value="cancelled">Отменено</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label>Заметки</label>
                    <textarea v-model="editForm.notes" class="form-control" rows="3"></textarea>
                </div>
                
                <!-- Процедуры -->
                <div class="procedures-section">
                    <h3>Процедуры</h3>
                    
                    <div class="add-procedure-row">
                        <select v-model="selectedCategory" @change="filterProcedures" class="form-control">
                            <option value="">Все категории</option>
                            <option v-for="cat in procedureCategories" :key="cat" :value="cat">
                                {{ cat }}
                            </option>
                        </select>
                        
                        <select v-model="selectedProcedureId" class="form-control">
                            <option value="">Выберите процедуру</option>
                            <option v-for="proc in filteredProcedures" :key="proc.id" :value="proc.id">
                                {{ proc.name }} - {{ formatPrice(proc.price) }} ₽ ({{ proc.duration_minutes }} мин)
                            </option>
                        </select>
                        
                        <button class="btn btn-primary" @click="addVisit" :disabled="!selectedProcedureId">
                            + Добавить
                        </button>
                    </div>
                    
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
                <div class="photos-section">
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
                            id="day-photo-upload"
                            class="photo-input"
                        >
                        <label for="day-photo-upload" class="btn btn-secondary">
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
                
                <div class="modal-actions">
                    <button class="btn btn-danger" @click="deleteAppointment(editingAppointment?.id)">Удалить</button>
                    <button class="btn btn-secondary" @click="closeEditAppointment">Отмена</button>
                    <button class="btn btn-primary" @click="saveEditAppointment">Сохранить</button>
                </div>
            </div>
        </div>
        
        <!-- Список записей -->
        <div class="appointments-section">
            <h2>📋 Записи на день</h2>
            
            <div v-if="appointments.length === 0" class="no-appointments">
                <p>На этот день записей нет</p>
                <button class="btn btn-primary" @click="createNewAppointment">
                    + Добавить запись
                </button>
            </div>
            
            <div v-else class="appointments-grid">
                <div 
                    v-for="apt in sortedAppointments" 
                    :key="apt.id"
                    class="appointment-card"
                >
                    <div class="card-header">
                        <div class="card-time">
                            <span class="time-icon">🕐</span>
                            {{ formatTime(apt.appointment_date) }}
                            <span v-if="apt.totalDuration" class="duration-badge">
                                {{ apt.totalDuration }} мин
                            </span>
                        </div>
                        <div class="card-status" :class="apt.status">
                            {{ getStatusText(apt.status) }}
                        </div>
                    </div>
                    
                    <div class="card-body">
                        <div class="client-name">{{ apt.full_name }}</div>
                        <div class="client-phone">📞 {{ apt.phone }}</div>
                        <div v-if="apt.notes" class="apt-notes">
                            📝 {{ apt.notes }}
                        </div>
                        
                        <!-- Процедуры -->
                        <div v-if="apt.procedures && apt.procedures.length > 0" class="procedures-list">
                            <div class="procedures-title">Процедуры:</div>
                            <div v-for="proc in apt.procedures" :key="proc.id" class="procedure-item">
                                <span class="proc-name">{{ proc.procedure_type }}</span>
                                <span class="proc-price" v-if="proc.price">{{ formatPrice(proc.price) }} ₽</span>
                            </div>
                            <div class="procedures-total">
                                <strong>Итого: {{ formatPrice(apt.totalPrice) }} ₽</strong>
                            </div>
                        </div>
                    </div>
                    
                    <div class="card-actions">
                        <button class="btn btn-primary btn-small" @click="viewAppointment(apt)">
                            ✏️ Редактировать
                        </button>
                        <button class="btn btn-danger btn-small" @click="deleteAppointment(apt.id)">
                            🗑️ Удалить
                        </button>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Итоговая статистика -->
        <div class="day-summary" v-if="appointments.length > 0">
            <div class="summary-card">
                <div class="summary-icon">📅</div>
                <div class="summary-value">{{ appointments.length }}</div>
                <div class="summary-label">Записей</div>
            </div>
            <div class="summary-card">
                <div class="summary-icon">⏰</div>
                <div class="summary-value">{{ busySlotsCount }} / {{ timeSlots.length }}</div>
                <div class="summary-label">Занято слотов</div>
            </div>
            <div class="summary-card">
                <div class="summary-icon">💰</div>
                <div class="summary-value">{{ formatPrice(totalRevenue) }} ₽</div>
                <div class="summary-label">Выручка</div>
            </div>
            <div class="summary-card">
                <div class="summary-icon">⏱️</div>
                <div class="summary-value">{{ totalMinutes }} ч</div>
                <div class="summary-label">Рабочее время</div>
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
const selectedDate = ref(null);
const appointments = ref([]);
const visits = ref([]);
const editingAppointment = ref(null);
const showEditAppointment = ref(false);
const showNewAppointment = ref(false);
const procedures = ref([]);
const procedureCategories = ref([]);
const selectedCategory = ref('');
const selectedProcedureId = ref('');
const filteredProcedures = ref([]);
const photos = ref([]);
const newPhotos = ref([]);
const previewUrls = ref([]);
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

// Генерация слотов с 8:00 до 22:00 каждые 30 минут
const timeSlots = ref([]);

const generateTimeSlots = () => {
    const slots = [];
    const startHour = 8;
    const endHour = 22;
    
    for (let hour = startHour; hour < endHour; hour++) {
        for (let minute = 0; minute < 60; minute += 30) {
            const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
            slots.push({
                time,
                hour,
                minute,
                appointments: [],
                isFree: true
            });
        }
    }
    
    return slots;
};

const sortedAppointments = computed(() => {
    return [...appointments.value].sort((a, b) => {
        return new Date(a.appointment_date) - new Date(b.appointment_date);
    });
});

const busySlotsCount = computed(() => {
    return timeSlots.value.filter(slot => !slot.isFree).length;
});

const totalRevenue = computed(() => {
    // Считаем только не отменённые записи
    return appointments.value
        .filter(apt => apt.status !== 'cancelled')
        .reduce((sum, apt) => {
            return sum + (apt.totalPrice || 0);
        }, 0);
});

const totalMinutes = computed(() => {
    // Считаем только не отменённые записи
    const total = appointments.value
        .filter(apt => apt.status !== 'cancelled')
        .reduce((sum, apt) => {
            return sum + (apt.totalDuration || 0);
        }, 0);
    return (total / 60).toFixed(1);
});

const clients = ref([]);

onMounted(async () => {
    const dateParam = route.params.date;
    if (dateParam) {
        selectedDate.value = new Date(dateParam);
        timeSlots.value = generateTimeSlots();
        await loadClients();
        await loadProcedures();
        await loadData();
    }
});

const loadClients = async () => {
    try {
        const response = await axios.get('/clients');
        clients.value = response.data;
    } catch (error) {
        console.error('Error loading clients:', error);
    }
};

const loadProcedures = async () => {
    try {
        const response = await axios.get('/procedures');
        procedures.value = response.data;
        
        const categories = [...new Set(procedures.value.map(p => p.category))];
        procedureCategories.value = categories;
        
        filteredProcedures.value = procedures.value;
    } catch (error) {
        console.error('Error loading procedures:', error);
    }
};

const loadVisits = async (appointmentId) => {
    try {
        const response = await axios.get(`/appointments/${appointmentId}/visits`);
        visits.value = response.data || [];
    } catch (error) {
        console.error('Error loading visits:', error);
        visits.value = [];
    }
};

const addVisit = async () => {
    if (!selectedProcedureId.value) return;
    
    const procedure = procedures.value.find(p => p.id === parseInt(selectedProcedureId.value));
    if (!procedure) return;
    
    try {
        await axios.post('/visits', {
            appointmentId: editingAppointment.value.id,
            procedureType: procedure.name,
            price: procedure.price,
            durationMinutes: procedure.duration_minutes,
            description: procedure.description
        });
        
        selectedProcedureId.value = '';
        await loadVisits(editingAppointment.value.id);
        await loadData();
    } catch (error) {
        console.error('Error adding visit:', error);
        alert('Ошибка при добавлении процедуры');
    }
};

const deleteVisit = async (visitId) => {
    if (!confirm('Удалить эту процедуру?')) return;
    
    try {
        await axios.delete(`/visits/${visitId}`);
        await loadVisits(editingAppointment.value.id);
        await loadData();
    } catch (error) {
        console.error('Error deleting visit:', error);
        alert('Ошибка при удалении процедуры');
    }
};

const filterProcedures = () => {
    if (selectedCategory.value) {
        filteredProcedures.value = procedures.value.filter(p => p.category === selectedCategory.value);
    } else {
        filteredProcedures.value = procedures.value;
    }
};

const checkTimeConflict = (appointmentId, newDateTime, totalDuration, excludeCancelled = true) => {
    const newDate = new Date(newDateTime);
    const newEndTime = new Date(newDate.getTime() + totalDuration * 60000);
    
    const conflicts = [];
    
    appointments.value.forEach(apt => {
        // Исключаем текущую запись
        if (apt.id === appointmentId) return;
        
        // Исключаем отменённые если нужно
        if (excludeCancelled && apt.status === 'cancelled') return;
        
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

const loadData = async () => {
    try {
        // Загружаем все записи
        const aptResponse = await axios.get('/appointments');
        const allAppointments = aptResponse.data;
        
        // Фильтруем по дате
        const dateStr = selectedDate.value.toISOString().split('T')[0];
        appointments.value = allAppointments.filter(apt => {
            const aptDate = new Date(apt.appointment_date).toISOString().split('T')[0];
            return aptDate === dateStr;
        });
        
        // Загружаем все визиты
        const visitsResponse = await axios.get('/visits');
        visits.value = visitsResponse.data;
        
        // Добавляем процедуры и подсчитываем totals к каждой записи
        const updatedAppointments = await Promise.all(
            appointments.value.map(async (apt) => {
                const aptVisits = visits.value.filter(v => v.appointment_id === apt.id);
                
                // Загружаем процедуры для этой записи (если есть)
                let procedures = [];
                try {
                    const procResponse = await axios.get(`/appointments/${apt.id}/visits`);
                    procedures = procResponse.data || [];
                } catch (e) {
                    procedures = [];
                }
                
                const totalPrice = procedures.reduce((sum, p) => sum + (parseFloat(p.price) || 0), 0);
                const totalDuration = procedures.reduce((sum, p) => sum + (parseInt(p.duration_minutes) || 0), 0);
                
                return {
                    ...apt,
                    procedures,
                    totalPrice,
                    totalDuration
                };
            })
        );
        
        appointments.value = updatedAppointments;
        
        // Заполняем слоты
        fillTimeSlots();
    } catch (error) {
        console.error('Error loading day data:', error);
    }
};

const fillTimeSlots = () => {
    // Сбрасываем все слоты в свободные
    timeSlots.value.forEach(slot => {
        slot.appointments = [];
        slot.isFree = true;
    });
    
    // Заполняем слоты на основе записей (исключая отменённые)
    const activeAppointments = appointments.value.filter(apt => apt.status !== 'cancelled');
    
    activeAppointments.forEach(apt => {
        const aptDate = new Date(apt.appointment_date);
        const startHour = aptDate.getHours();
        const startMinute = aptDate.getMinutes();
        
        // Определяем индекс начального слота (30-минутные интервалы)
        let startIndex = -1;
        for (let i = 0; i < timeSlots.value.length; i++) {
            const slot = timeSlots.value[i];
            if (slot.hour === startHour && slot.minute === (startMinute < 30 ? 0 : 30)) {
                startIndex = i;
                break;
            }
        }
        
        if (startIndex === -1) return;
        
        // Определяем количество слотов для блокировки (исходя из длительности)
        const duration = apt.totalDuration || 30; // По умолчанию 30 минут
        const slotsNeeded = Math.ceil(duration / 30);
        
        // Блокируем слоты
        for (let i = 0; i < slotsNeeded && (startIndex + i) < timeSlots.value.length; i++) {
            const slot = timeSlots.value[startIndex + i];
            slot.appointments.push(apt);
            slot.isFree = false;
        }
    });
};

const getSlotClass = (slot) => {
    if (slot.isFree) return 'slot-free';
    return 'slot-busy';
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

const goBack = () => {
    router.push('/appointments');
};

const createNewAppointment = () => {
    router.push('/appointments');
};

const createAppointmentForTime = (slot) => {
    // Формируем дату из слота
    const year = selectedDate.value.getFullYear();
    const month = String(selectedDate.value.getMonth() + 1).padStart(2, '0');
    const day = String(selectedDate.value.getDate()).padStart(2, '0');
    const dateTime = `${year}-${month}-${day}T${slot.time}`;
    
    newAppointment.value = {
        clientId: '',
        date: dateTime,
        status: 'pending',
        notes: ''
    };
    
    showNewAppointment.value = true;
};

const viewAppointment = async (apt) => {
    try {
        editingAppointment.value = apt;
        editForm.value = {
            clientId: apt.client_id,
            date: formatDateForInput(apt.appointment_date),
            status: apt.status,
            notes: apt.notes || ''
        };
        
        // Загружаем процедуры записи
        await loadVisits(apt.id);
        
        // Загружаем фото (бэкенд возвращает готовый массив URL)
        photos.value = apt.photos || [];
        newPhotos.value = [];
        previewUrls.value = [];
        
        showEditAppointment.value = true;
    } catch (error) {
        console.error('Error loading appointment:', error);
        alert('Ошибка при загрузке записи');
    }
};

const closeNewAppointment = () => {
    showNewAppointment.value = false;
    newAppointment.value = {
        clientId: '',
        date: '',
        status: 'pending',
        notes: ''
    };
};

const closeEditAppointment = () => {
    showEditAppointment.value = false;
    editingAppointment.value = null;
    photos.value = [];
    newPhotos.value = [];
    previewUrls.value = [];
};

const handlePhotoChange = (event) => {
    const files = Array.from(event.target.files);
    newPhotos.value = files;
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
        
        const response = await axios.get(`/appointments/${editingAppointment.value.id}`);
        photos.value = response.data.photos || [];
        
        alert('Фото удалено');
    } catch (error) {
        console.error('Error deleting photo:', error);
        alert('Ошибка при удалении фото');
    }
};

const openPhotoViewer = (photo) => {
    window.open(photo, '_blank');
};

const saveNewAppointment = async () => {
    try {
        // Проверяем конфликты времени (для новой записи ID = null)
        const totalDuration = 30; // По умолчанию 30 минут для новой записи
        const conflicts = checkTimeConflict(null, newAppointment.value.date, totalDuration);
        
        // Блокируем сохранение при жёстком конфликте
        const hardConflicts = conflicts.filter(c => c.type === 'hard');
        if (hardConflicts.length > 0) {
            const conflictMsg = hardConflicts.map(c => 
                `${c.appointment.full_name} (${formatTime(c.appointment.appointment_date)})`
            ).join(', ');
            alert(`⛔ Нельзя сохранить: пересечение с подтверждёнными записями:\n${conflictMsg}`);
            return;
        }
        
        // Предупреждаем о мягком конфликте
        const softConflicts = conflicts.filter(c => c.type === 'soft');
        if (softConflicts.length > 0) {
            const conflictMsg = softConflicts.map(c => 
                `${c.appointment.full_name} (${formatTime(c.appointment.appointment_date)})`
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
        await loadData();
        alert('Запись успешно создана!');
    } catch (error) {
        console.error('Error creating appointment:', error);
        alert('Ошибка при создании записи');
    }
};

const saveEditAppointment = async () => {
    try {
        // Проверяем конфликты времени
        const totalDuration = visits.value.reduce((sum, v) => sum + (parseInt(v.duration_minutes) || 0), 0) || 30;
        const conflicts = checkTimeConflict(editingAppointment.value.id, editForm.value.date, totalDuration);
        
        // Блокируем сохранение при жёстком конфликте
        const hardConflicts = conflicts.filter(c => c.type === 'hard');
        if (hardConflicts.length > 0) {
            const conflictMsg = hardConflicts.map(c => 
                `${c.appointment.full_name} (${formatTime(c.appointment.appointment_date)})`
            ).join(', ');
            alert(`⛔ Нельзя сохранить: пересечение с подтверждёнными записями:\n${conflictMsg}`);
            return;
        }
        
        // Предупреждаем о мягком конфликте
        const softConflicts = conflicts.filter(c => c.type === 'soft');
        if (softConflicts.length > 0) {
            const conflictMsg = softConflicts.map(c => 
                `${c.appointment.full_name} (${formatTime(c.appointment.appointment_date)})`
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
        await loadData();
        alert('Запись обновлена!');
    } catch (error) {
        console.error('Error updating appointment:', error);
        alert('Ошибка при обновлении записи');
    }
};

const deleteAppointment = async (id) => {
    if (!confirm('Вы уверены, что хотите удалить запись?')) return;
    
    try {
        await axios.delete(`/appointments/${id}`);
        showEditAppointment.value = false;
        await loadData();
        alert('Запись удалена');
    } catch (error) {
        console.error('Error deleting appointment:', error);
        alert('Ошибка при удалении');
    }
};

const handleSlotClick = (slot) => {
    if (slot.isFree) {
        // Клик на свободный слот - новая запись
        createAppointmentForTime(slot);
    } else if (slot.appointments.length === 1) {
        // Клик на занятый слот с одной записью - редактирование
        viewAppointment(slot.appointments[0]);
    } else if (slot.appointments.length > 1) {
        // Несколько записей в слоте - показать выбор
        const apt = slot.appointments[0];
        viewAppointment(apt);
    }
};

const getTotalDuration = () => {
    return visits.value.reduce((sum, v) => sum + (parseInt(v.duration_minutes) || 0), 0);
};

const getTotalPrice = () => {
    return visits.value.reduce((sum, v) => sum + (parseFloat(v.price) || 0), 0);
};

const formatDayTitle = (date) => {
    if (!date) return '';
    return date.toLocaleDateString('ru-RU', { 
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
};

const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
};

const formatDateForInput = (dateString) => {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const formatPrice = (price) => {
    return new Intl.NumberFormat('ru-RU').format(price);
};
</script>

<style scoped>
.modal {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
}

.modal-content {
    background: white;
    border-radius: 12px;
    padding: 25px;
    width: 90%;
    max-width: 400px;
    max-height: 90vh;
    overflow-y: auto;
}

.modal-content-large {
    max-width: 600px;
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
}

.modal-header h2 {
    margin: 0;
    color: #333;
}

.close-btn {
    background: none;
    border: none;
    font-size: 1.5em;
    cursor: pointer;
    color: #666;
}

.close-btn:hover {
    color: #333;
}

.form-group {
    margin-bottom: 15px;
}

.form-group label {
    display: block;
    margin-bottom: 5px;
    font-weight: 600;
    color: #333;
}

.form-control {
    width: 100%;
    padding: 10px;
    border: 1px solid #ddd;
    border-radius: 6px;
    font-size: 1em;
}

.form-control:focus {
    outline: none;
    border-color: #667eea;
}

/* Procedures Section */
.procedures-section {
    margin: 20px 0;
    padding: 15px;
    background: #f8f9fa;
    border-radius: 8px;
}

.procedures-section h3 {
    margin: 0 0 15px 0;
    color: #333;
}

.add-procedure-row {
    display: flex;
    gap: 10px;
    margin-bottom: 15px;
    flex-wrap: wrap;
}

.add-procedure-row .form-control {
    flex: 1;
    min-width: 150px;
}

.visits-list {
    max-height: 300px;
    overflow-y: auto;
}

.no-visits {
    text-align: center;
    padding: 20px;
    color: #666;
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

.modal-actions {
    display: flex;
    gap: 10px;
    justify-content: flex-end;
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

.btn-secondary {
    background: #6c757d;
    color: white;
}

.btn-secondary:hover {
    background: #5a6268;
}

.btn-danger {
    background: #dc3545;
    color: white;
}

.btn-danger:hover {
    background: #c82333;
}

.btn-small {
    padding: 8px 15px;
    font-size: 0.85em;
}

.container {
    padding: 20px;
    max-width: 1400px;
    margin: 0 auto;
}

.header {
    display: flex;
    align-items: center;
    gap: 20px;
    margin-bottom: 30px;
}

.btn-back {
    padding: 10px 20px;
    background: #6c757d;
    color: white;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    font-size: 1em;
    transition: all 0.3s;
}

.btn-back:hover {
    background: #5a6268;
}

.header h1 {
    flex: 1;
    color: #333;
    text-transform: capitalize;
}

/* Hourly Schedule */
.hourly-schedule-section {
    background: white;
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 30px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.hourly-schedule-section h2 {
    margin: 0 0 20px 0;
    color: #333;
}

.schedule-timeline {
    display: flex;
    flex-direction: column;
    gap: 2px;
    max-height: 800px;
    overflow-y: auto;
    border: 2px solid #e0e0e0;
    border-radius: 8px;
}

.time-slot {
    display: flex;
    min-height: 70px;
    border-bottom: 1px solid #e0e0e0;
    transition: all 0.3s;
    cursor: pointer;
}

.time-slot:last-child {
    border-bottom: none;
}

.time-slot.slot-free {
    background: #d4edda;
}

.time-slot.slot-free:hover {
    background: #c3e6cb;
    cursor: pointer;
}

.time-slot.slot-busy {
    background: #fff3cd;
}

.time-slot.slot-busy:hover {
    background: #ffe69c;
    cursor: pointer;
}

.time-slot-label {
    width: 80px;
    min-width: 80px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 10px;
    font-weight: 600;
    color: #666;
    background: #f8f9fa;
    border-right: 2px solid #e0e0e0;
    font-size: 0.9em;
}

.time-slot-content {
    flex: 1;
    padding: 10px;
    display: flex;
    align-items: center;
}

.free-slot-content {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
}

.busy-slot-content {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    width: 100%;
}

.slot-appointment {
    flex: 1;
    min-width: 200px;
    background: white;
    padding: 10px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.3s;
    border-left: 4px solid #667eea;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.slot-appointment:hover {
    transform: scale(1.02);
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.2);
}

.slot-appointment.pending {
    border-left-color: #ffc107;
}

.slot-appointment.confirmed {
    border-left-color: #17a2b8;
}

.slot-appointment.completed {
    border-left-color: #28a745;
}

.slot-appointment.cancelled {
    border-left-color: #dc3545;
    opacity: 0.5;
}

.apt-info {
    flex: 1;
}

.apt-client {
    font-weight: 600;
    color: #333;
    margin-bottom: 3px;
}

.apt-duration {
    font-size: 0.8em;
    color: #666;
}

.apt-status {
    font-size: 0.7em;
    padding: 3px 8px;
    border-radius: 12px;
    text-transform: uppercase;
    font-weight: 600;
    margin-left: 10px;
}

.apt-status.pending {
    background: #fff3cd;
    color: #856404;
}

.apt-status.confirmed {
    background: #d1ecf1;
    color: #0c5460;
}

.apt-status.completed {
    background: #d4edda;
    color: #155724;
}

.apt-status.cancelled {
    background: #f8d7da;
    color: #721c24;
}

/* Appointments Section */
.appointments-section {
    background: white;
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 30px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.appointments-section h2 {
    margin: 0 0 20px 0;
    color: #333;
}

.no-appointments {
    text-align: center;
    padding: 60px 20px;
    background: #f8f9fa;
    border-radius: 8px;
    color: #666;
}

.no-appointments p {
    margin-bottom: 20px;
    font-size: 1.1em;
}

.appointments-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 20px;
}

.appointment-card {
    background: white;
    border: 2px solid #e0e0e0;
    border-radius: 12px;
    padding: 15px;
    transition: all 0.3s;
}

.appointment-card:hover {
    border-color: #667eea;
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.1);
}

.card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 15px;
    padding-bottom: 10px;
    border-bottom: 1px solid #f0f0f0;
}

.card-time {
    font-weight: 600;
    color: #667eea;
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

.time-icon {
    font-size: 1.2em;
}

.duration-badge {
    background: #667eea;
    color: white;
    padding: 2px 8px;
    border-radius: 12px;
    font-size: 0.75em;
}

.card-status {
    padding: 5px 12px;
    border-radius: 12px;
    font-size: 0.75em;
    text-transform: uppercase;
    font-weight: 600;
}

.card-status.pending {
    background: #fff3cd;
    color: #856404;
}

.card-status.confirmed {
    background: #d1ecf1;
    color: #0c5460;
}

.card-status.completed {
    background: #d4edda;
    color: #155724;
}

.card-status.cancelled {
    background: #f8d7da;
    color: #721c24;
}

.card-body {
    margin-bottom: 15px;
}

.card-body .client-name {
    font-weight: 600;
    color: #333;
    margin-bottom: 8px;
    font-size: 1.1em;
}

.card-body .client-phone {
    color: #666;
    margin-bottom: 8px;
}

.apt-notes {
    color: #888;
    font-size: 0.9em;
    font-style: italic;
    padding: 8px;
    background: #f8f9fa;
    border-radius: 6px;
    margin-top: 10px;
}

.procedures-list {
    margin-top: 15px;
    padding-top: 15px;
    border-top: 1px solid #e0e0e0;
}

.procedures-title {
    font-weight: 600;
    color: #666;
    margin-bottom: 10px;
    font-size: 0.9em;
}

.procedure-item {
    display: flex;
    justify-content: space-between;
    padding: 5px 0;
    font-size: 0.9em;
}

.proc-name {
    color: #333;
}

.proc-price {
    color: #28a745;
    font-weight: 600;
}

.procedures-total {
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px dashed #e0e0e0;
    text-align: right;
    color: #28a745;
    font-weight: 700;
}

.card-actions {
    display: flex;
    gap: 10px;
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

.btn-danger {
    background: #dc3545;
    color: white;
}

.btn-danger:hover {
    background: #c82333;
}

.btn-small {
    padding: 8px 15px;
    font-size: 0.85em;
}

/* Day Summary */
.day-summary {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 20px;
    margin-top: 30px;
}

.summary-card {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    border-radius: 12px;
    padding: 25px;
    text-align: center;
    transition: transform 0.3s;
}

.summary-card:hover {
    transform: translateY(-5px);
}

.summary-icon {
    font-size: 2.5em;
    margin-bottom: 10px;
}

.summary-value {
    font-size: 2em;
    font-weight: 700;
    margin-bottom: 5px;
}

.summary-label {
    font-size: 0.9em;
    opacity: 0.9;
}

/* Mobile Responsive Styles */
@media (max-width: 768px) {
    .container {
        padding: 10px;
    }
    
    .header {
        flex-direction: column;
        align-items: stretch;
        gap: 10px;
        margin-bottom: 20px;
    }
    
    .btn-back {
        width: 100%;
        padding: 12px 20px;
    }
    
    .header h1 {
        font-size: 1.3em;
        text-align: center;
    }
    
    .hourly-schedule-section {
        padding: 15px;
    }
    
    .hourly-schedule-section h2,
    .appointments-section h2 {
        font-size: 1.2em;
    }
    
    .time-slot {
        min-height: 60px;
    }
    
    .time-slot-label {
        width: 60px;
        min-width: 60px;
        font-size: 0.8em;
        padding: 5px;
    }
    
    .time-slot-content {
        padding: 5px;
    }
    
    .slot-appointment {
        min-width: 100%;
        padding: 8px;
        flex-direction: column;
        align-items: flex-start;
        gap: 5px;
    }
    
    .apt-status {
        margin-left: 0;
        align-self: flex-start;
    }
    
    .appointments-grid {
        grid-template-columns: 1fr;
        gap: 15px;
    }
    
    .appointment-card {
        padding: 12px;
    }
    
    .card-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
    }
    
    .card-actions {
        flex-direction: column;
    }
    
    .card-actions .btn {
        width: 100%;
    }
    
    .day-summary {
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
    }
    
    .summary-card {
        padding: 15px 10px;
    }
    
    .summary-icon {
        font-size: 2em;
    }
    
    .summary-value {
        font-size: 1.5em;
    }
    
    .summary-label {
        font-size: 0.8em;
    }
    
    .procedures-total {
        flex-direction: column;
        gap: 10px;
    }
    
    .modal-content {
        width: 95%;
        padding: 15px;
    }
    
    .add-procedure-row {
        flex-direction: column;
    }
    
    .add-procedure-row .form-control {
        min-width: 100%;
    }
}

@media (max-width: 480px) {
    .header h1 {
        font-size: 1.1em;
    }
    
    .time-slot {
        min-height: 50px;
    }
    
    .time-slot-label {
        width: 50px;
        font-size: 0.75em;
    }
    
    .slot-appointment .apt-client {
        font-size: 0.85em;
    }
    
    .slot-appointment .apt-duration {
        font-size: 0.75em;
    }
    
    .day-summary {
        grid-template-columns: 1fr;
    }
    
    .summary-card {
        padding: 12px 10px;
    }
    
    .btn {
        padding: 10px 15px;
        font-size: 0.9em;
    }
    
    .modal-content {
        padding: 10px;
    }
}
</style>
