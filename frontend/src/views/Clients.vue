<template>
    <div class="container">
        <div class="header">
            <h1>Клиенты</h1>
            <button class="btn btn-primary" @click="showForm = true">
                + Добавить клиента
            </button>
        </div>
        
        <div class="search-bar">
            <input 
                type="text" 
                v-model="searchQuery" 
                placeholder="Поиск по ФИО или телефону..."
                class="search-input"
            >
        </div>
        
        <div class="client-list">
            <div v-for="client in filteredClients" :key="client.id" class="client-item">
                <div class="client-info">
                    <div class="client-name">{{ client.full_name }}</div>
                    <div class="client-phone">{{ client.phone }}</div>
                    <div v-if="client.email" class="client-email">{{ client.email }}</div>
                </div>
                <div class="client-actions">
                    <button class="btn btn-primary" @click="viewClient(client.id)">
                        Открыть
                    </button>
                    <button class="btn btn-danger" @click="deleteClient(client.id)">
                        Удалить
                    </button>
                </div>
            </div>
            <div v-if="filteredClients.length === 0" class="no-data">
                <p>Клиенты не найдены</p>
                <button class="btn btn-primary" @click="showForm = true">Добавить первого клиента</button>
            </div>
        </div>
        
        <!-- Client Form Modal -->
        <div v-if="showForm" class="modal">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>{{ editingClient ? 'Редактировать клиента' : 'Новый клиент' }}</h2>
                    <button class="close-btn" @click="showForm = false">&times;</button>
                </div>
                <form @submit.prevent="saveClient" class="client-form">
                    <div class="form-group">
                        <label>ФИО *</label>
                        <input 
                            type="text" 
                            v-model="clientForm.fullName" 
                            required
                            placeholder="Иванов Иван Иванович"
                        >
                    </div>
                    <div class="form-group">
                        <label>Телефон *</label>
                        <input 
                            type="tel" 
                            v-model="clientForm.phone" 
                            required
                            placeholder="+7 (999) 123-45-67"
                        >
                    </div>
                    <div class="form-group">
                        <label>Email</label>
                        <input 
                            type="email" 
                            v-model="clientForm.email" 
                            placeholder="email@example.com"
                        >
                    </div>
                    <div class="form-group">
                        <label>Адрес</label>
                        <input 
                            type="text" 
                            v-model="clientForm.address" 
                            placeholder="Город, улица, дом"
                        >
                    </div>
                    <div class="form-group">
                        <label>Примечания</label>
                        <textarea 
                            v-model="clientForm.notes" 
                            rows="3"
                            placeholder="Дополнительная информация..."
                        ></textarea>
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn" @click="showForm = false">Отмена</button>
                        <button type="submit" class="btn btn-primary">Сохранить</button>
                    </div>
                </form>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';

const router = useRouter();
const clients = ref([]);
const searchQuery = ref('');
const showForm = ref(false);
const editingClient = ref(null);
const clientForm = ref({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    notes: ''
});

onMounted(async () => {
    await loadClients();
});

const loadClients = async () => {
    try {
        const response = await axios.get('/clients');
        clients.value = response.data;
    } catch (error) {
        console.error('Error loading clients:', error);
    }
};

const filteredClients = computed(() => {
    if (!searchQuery.value) return clients.value;
    
    const query = searchQuery.value.toLowerCase();
    return clients.value.filter(client => 
        client.full_name.toLowerCase().includes(query) ||
        client.phone.toLowerCase().includes(query)
    );
});

const showClientForm = (client = null) => {
    editingClient.value = client;
    if (client) {
        clientForm.value = {
            fullName: client.full_name,
            phone: client.phone,
            email: client.email || '',
            address: client.address || '',
            notes: client.notes || ''
        };
    } else {
        clientForm.value = {
            fullName: '',
            phone: '',
            email: '',
            address: '',
            notes: ''
        };
    }
    showForm.value = true;
};

const saveClient = async () => {
    try {
        if (editingClient.value) {
            await axios.put(`/clients/${editingClient.value.id}`, clientForm.value);
        } else {
            await axios.post('/clients', clientForm.value);
        }
        showForm.value = false;
        await loadClients();
    } catch (error) {
        console.error('Error saving client:', error);
        alert('Ошибка при сохранении клиента');
    }
};

const deleteClient = async (id) => {
    if (!confirm('Вы уверены, что хотите удалить клиента?')) return;
    
    try {
        await axios.delete(`/clients/${id}`);
        await loadClients();
    } catch (error) {
        console.error('Error deleting client:', error);
        alert('Ошибка при удалении клиента');
    }
};

const viewClient = (id) => {
    router.push(`/clients/${id}`);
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
    margin-bottom: 20px;
}

.header h1 {
    font-size: 1.8em;
    color: #333;
}

.search-bar {
    margin-bottom: 20px;
}

.search-input {
    width: 100%;
    padding: 12px 15px;
    border: 2px solid #e0e0e0;
    border-radius: 8px;
    font-size: 1em;
    transition: border-color 0.3s;
}

.search-input:focus {
    border-color: #667eea;
    outline: none;
}

.client-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.client-item {
    background: white;
    padding: 20px;
    border-radius: 12px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
    transition: transform 0.3s, box-shadow 0.3s;
}

.client-item:hover {
    transform: translateY(-2px);
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.15);
}

.client-info {
    flex: 1;
}

.client-name {
    font-weight: 600;
    font-size: 1.1em;
    color: #333;
    margin-bottom: 5px;
}

.client-phone {
    color: #666;
    margin-bottom: 3px;
}

.client-email {
    color: #888;
    font-size: 0.9em;
}

.client-actions {
    display: flex;
    gap: 10px;
}

.no-data {
    text-align: center;
    padding: 40px;
    background: #f8f9fa;
    border-radius: 12px;
    color: #666;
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
</style>
