<template>
    <div class="login-container">
        <div class="login-card">
            <div class="login-header">
                <h1>Парикмахер</h1>
                <p>Вход в систему управления</p>
            </div>
            
            <form @submit.prevent="handleLogin" class="login-form">
                <div class="form-group">
                    <label for="email">Email</label>
                    <input 
                        type="email" 
                        id="email"
                        v-model="form.email" 
                        required
                        placeholder="admin@barber.local"
                    >
                </div>
                
                <div class="form-group">
                    <label for="password">Пароль</label>
                    <input 
                        type="password" 
                        id="password"
                        v-model="form.password" 
                        required
                        placeholder="••••••••"
                    >
                </div>
                
                <div v-if="error" class="error-message">
                    {{ error }}
                </div>
                
                <button type="submit" class="btn btn-primary" :disabled="loading">
                    {{ loading ? 'Вход...' : 'Войти' }}
                </button>
            </form>
        </div>
    </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';

const router = useRouter();
const loading = ref(false);
const error = ref('');

const form = reactive({
    email: '',
    password: ''
});

const handleLogin = async () => {
    loading.value = true;
    error.value = '';
    
    try {
        const response = await axios.post('/auth/login', form);
        
        // Сохраняем токен
        localStorage.setItem('token', response.data.token);
        
        // Настраиваем axios по умолчанию
        axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
        
        // Перенаправляем на главную
        router.push('/');
    } catch (err) {
        error.value = err.response?.data?.message || 'Ошибка входа. Проверьте данные.';
    } finally {
        loading.value = false;
    }
};
</script>

<style scoped>
.login-container {
    min-height: 100vh;
    display: flex;
    justify-content: center;
    align-items: center;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    padding: 20px;
}

.login-card {
    background: white;
    border-radius: 16px;
    padding: 40px;
    width: 100%;
    max-width: 400px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}

.login-header {
    text-align: center;
    margin-bottom: 30px;
}

.login-header h1 {
    color: #333;
    margin: 0 0 10px 0;
    font-size: 2em;
}

.login-header p {
    color: #666;
    margin: 0;
}

.login-form {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.form-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.form-group label {
    font-weight: 500;
    color: #333;
}

.form-group input {
    padding: 12px 15px;
    border: 2px solid #e0e0e0;
    border-radius: 8px;
    font-size: 1em;
    transition: border-color 0.3s;
}

.form-group input:focus {
    border-color: #667eea;
    outline: none;
}

.error-message {
    color: #721c24;
    background: #f8d7da;
    padding: 10px;
    border-radius: 8px;
    text-align: center;
    font-size: 0.9em;
}

.btn {
    padding: 12px 20px;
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

.btn-primary:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 5px 20px rgba(102, 126, 234, 0.4);
}

.btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}
</style>
