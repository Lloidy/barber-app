<template>
    <div class="container">
        <div class="header">
            <h1>Процедуры</h1>
            <button class="btn btn-primary" @click="showForm = true">
                + Добавить процедуру
            </button>
        </div>
        
        <div class="procedures-list">
            <div v-for="category in groupedProcedures" :key="category.name" class="category-section">
                <h2 class="category-title">{{ category.name }}</h2>
                <div class="procedure-cards">
                    <div v-for="procedure in category.procedures" :key="procedure.id" class="procedure-card">
                        <div class="procedure-header">
                            <h3>{{ procedure.name }}</h3>
                            <div class="procedure-actions">
                                <button class="btn-edit" @click="editProcedure(procedure)">✏️</button>
                                <button class="btn-delete" @click="deleteProcedure(procedure.id)">🗑️</button>
                            </div>
                        </div>
                        <div class="procedure-info">
                            <div class="procedure-item">
                                <span class="label">⏱️ Время:</span>
                                <span class="value">{{ procedure.duration_minutes }} мин</span>
                            </div>
                            <div class="procedure-item">
                                <span class="label">💰 Цена:</span>
                                <span class="value price">{{ formatPrice(procedure.price) }} ₽</span>
                            </div>
                            <p v-if="procedure.description" class="procedure-description">
                                {{ procedure.description }}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
            
            <div v-if="procedures.length === 0" class="no-data">
                <p>Процедуры ещё не добавлены</p>
                <button class="btn btn-primary" @click="showForm = true">Добавить первую процедуру</button>
            </div>
        </div>
        
        <!-- Procedure Form Modal -->
        <div v-if="showForm" class="modal">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>{{ editingProcedure ? 'Редактировать процедуру' : 'Новая процедура' }}</h2>
                    <button class="close-btn" @click="showForm = false">&times;</button>
                </div>
                <form @submit.prevent="saveProcedure" class="procedure-form">
                    <div class="form-group">
                        <label>Название процедуры *</label>
                        <input 
                            type="text" 
                            v-model="form.name" 
                            required
                            placeholder="Стрижка женская"
                        >
                    </div>
                    
                    <div class="form-group">
                        <label>Категория *</label>
                        <div class="category-input-group">
                            <select v-model="form.category" class="category-select">
                                <option value="" disabled>Выберите категорию</option>
                                <option v-for="cat in categories" :key="cat" :value="cat">
                                    {{ cat }}
                                </option>
                                <option value="__new__">+ Новая категория</option>
                            </select>
                            <input 
                                v-if="form.category === '__new__'"
                                type="text" 
                                v-model="newCategory" 
                                placeholder="Название новой категории"
                                class="new-category-input"
                            >
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Время (мин) *</label>
                            <input 
                                type="number" 
                                v-model="form.durationMinutes" 
                                required
                                min="5"
                                step="5"
                                placeholder="30"
                            >
                        </div>
                        <div class="form-group">
                            <label>Цена (₽) *</label>
                            <input 
                                type="number" 
                                v-model="form.price" 
                                required
                                min="0"
                                placeholder="500"
                            >
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>Описание</label>
                        <textarea 
                            v-model="form.description" 
                            rows="3"
                            placeholder="Подробное описание процедуры..."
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

const procedures = ref([]);
const categories = ref([]);
const showForm = ref(false);
const editingProcedure = ref(null);
const newCategory = ref('');

const form = ref({
    name: '',
    category: '',
    price: null,
    durationMinutes: null,
    description: ''
});

onMounted(async () => {
    await Promise.all([loadProcedures(), loadCategories()]);
});

const loadProcedures = async () => {
    try {
        const response = await axios.get('/procedures');
        procedures.value = response.data;
    } catch (error) {
        console.error('Error loading procedures:', error);
    }
};

const loadCategories = async () => {
    try {
        const response = await axios.get('/procedures/categories');
        categories.value = response.data;
    } catch (error) {
        console.error('Error loading categories:', error);
    }
};

const groupedProcedures = computed(() => {
    const groups = {};
    procedures.value.forEach(proc => {
        if (!groups[proc.category]) {
            groups[proc.category] = [];
        }
        groups[proc.category].push(proc);
    });
    
    return Object.keys(groups)
        .sort()
        .map(name => ({
            name,
            procedures: groups[name]
        }));
});

const formatPrice = (price) => {
    return new Intl.NumberFormat('ru-RU').format(price);
};

const resetForm = () => {
    form.value = {
        name: '',
        category: '',
        price: null,
        durationMinutes: null,
        description: ''
    };
    newCategory.value = '';
    editingProcedure.value = null;
};

const editProcedure = (procedure) => {
    editingProcedure.value = procedure;
    form.value = {
        name: procedure.name,
        category: procedure.category,
        price: procedure.price,
        durationMinutes: procedure.duration_minutes,
        description: procedure.description || ''
    };
    newCategory.value = '';
    showForm.value = true;
};

const saveProcedure = async () => {
    try {
        const category = form.value.category === '__new__' ? newCategory.value : form.value.category;
        
        const procedureData = {
            name: form.value.name,
            category,
            price: parseFloat(form.value.price),
            durationMinutes: parseInt(form.value.durationMinutes),
            description: form.value.description
        };
        
        if (editingProcedure.value) {
            await axios.put(`/procedures/${editingProcedure.value.id}`, procedureData);
        } else {
            await axios.post('/procedures', procedureData);
        }
        
        showForm.value = false;
        resetForm();
        await Promise.all([loadProcedures(), loadCategories()]);
        alert('Процедура успешно сохранена!');
    } catch (error) {
        console.error('Error saving procedure:', error);
        alert('Ошибка при сохранении процедуры');
    }
};

const deleteProcedure = async (id) => {
    if (!confirm('Вы уверены, что хотите удалить процедуру?')) return;
    
    try {
        await axios.delete(`/procedures/${id}`);
        await loadProcedures();
        alert('Процедура удалена');
    } catch (error) {
        console.error('Error deleting procedure:', error);
        alert('Ошибка при удалении процедуры');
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

.header h1 {
    font-size: 1.8em;
    color: #333;
}

.procedures-list {
    display: flex;
    flex-direction: column;
    gap: 30px;
}

.category-section {
    background: white;
    border-radius: 12px;
    padding: 20px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.category-title {
    color: #667eea;
    font-size: 1.3em;
    margin-bottom: 20px;
    padding-bottom: 10px;
    border-bottom: 2px solid #f0f0f0;
}

.procedure-cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 15px;
}

.procedure-card {
    background: #f8f9fa;
    border-radius: 8px;
    padding: 15px;
    border-left: 4px solid #667eea;
    transition: all 0.3s;
}

.procedure-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
}

.procedure-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 10px;
}

.procedure-header h3 {
    margin: 0;
    color: #333;
    font-size: 1.1em;
    flex: 1;
}

.procedure-actions {
    display: flex;
    gap: 5px;
}

.btn-edit,
.btn-delete {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 1.2em;
    padding: 5px;
    border-radius: 4px;
    transition: all 0.3s;
}

.btn-edit:hover {
    background: #e0e0e0;
}

.btn-delete:hover {
    background: #ffe0e0;
}

.procedure-info {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.procedure-item {
    display: flex;
    justify-content: space-between;
    font-size: 0.95em;
}

.procedure-item .label {
    color: #666;
}

.procedure-item .value {
    font-weight: 600;
    color: #333;
}

.procedure-item .value.price {
    color: #28a745;
}

.procedure-description {
    margin: 10px 0 0 0;
    color: #666;
    font-size: 0.9em;
    line-height: 1.4;
}

.no-data {
    text-align: center;
    padding: 60px 20px;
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

.procedure-form {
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

.form-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 15px;
}

.category-input-group {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.category-select {
    width: 100%;
    padding: 10px;
    border: 2px solid #e0e0e0;
    border-radius: 8px;
    font-size: 1em;
}

.new-category-input {
    padding: 10px;
    border: 2px solid #667eea;
    border-radius: 8px;
    font-size: 1em;
    background: #f0f3ff;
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
