<template>
    <div class="app">
        <div class="sidebar">
            <div class="logo">
                <h2>Парикмахер</h2>
            </div>
            <nav class="nav-menu">
                <router-link to="/" class="nav-item">
                    <span class="icon">📊</span>
                    <span class="text">Главная</span>
                </router-link>
                <router-link to="/clients" class="nav-item">
                    <span class="icon">👥</span>
                    <span class="text">Клиенты</span>
                </router-link>
                <router-link to="/appointments" class="nav-item">
                    <span class="icon">📅</span>
                    <span class="text">Записи</span>
                </router-link>
                <router-link to="/procedures" class="nav-item">
                    <span class="icon">💈</span>
                    <span class="text">Процедуры</span>
                </router-link>
            </nav>
            <div class="user-info">
                <div class="user-name">Мастер</div>
                <button class="logout-btn" @click="logout">Выйти</button>
            </div>
        </div>
        <div class="main-content">
            <router-view />
        </div>
    </div>
</template>

<script setup>
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';

const router = useRouter();

onMounted(() => {
    // Check if token exists, if not redirect to login
    if (!localStorage.getItem('token')) {
        router.push('/login');
    }
});

const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    router.push('/login');
};
</script>

<style scoped>
.app {
    display: flex;
    min-height: 100vh;
}

.sidebar {
    width: 250px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 20px;
    display: flex;
    flex-direction: column;
}

.logo {
    margin-bottom: 40px;
    text-align: center;
}

.logo h2 {
    font-size: 1.5em;
    margin: 0;
}

.nav-menu {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.nav-item {
    display: flex;
    align-items: center;
    padding: 15px;
    color: white;
    text-decoration: none;
    border-radius: 10px;
    transition: all 0.3s;
}

.nav-item:hover {
    background: rgba(255, 255, 255, 0.2);
    transform: translateX(5px);
}

.nav-item.router-link-active {
    background: rgba(255, 255, 255, 0.3);
    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
}

.nav-item .icon {
    font-size: 1.3em;
    margin-right: 15px;
}

.nav-item .text {
    font-size: 1em;
}

.user-info {
    margin-top: auto;
    padding-top: 20px;
    border-top: 1px solid rgba(255, 255, 255, 0.2);
}

.user-name {
    margin-bottom: 15px;
    font-size: 1.1em;
}

.logout-btn {
    width: 100%;
    padding: 10px;
    background: rgba(255, 255, 255, 0.2);
    color: white;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.3s;
}

.logout-btn:hover {
    background: rgba(255, 255, 255, 0.3);
}

.main-content {
    flex: 1;
    background: #f5f7fa;
    padding: 20px;
    overflow-y: auto;
}

/* Mobile Responsive Styles */
@media (max-width: 768px) {
    .app {
        flex-direction: column;
    }
    
    .sidebar {
        width: 100%;
        padding: 10px 15px;
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        z-index: 100;
        box-shadow: 0 -5px 20px rgba(0, 0, 0, 0.1);
    }
    
    .logo {
        display: none;
    }
    
    .nav-menu {
        flex-direction: row;
        justify-content: space-around;
        gap: 5px;
    }
    
    .nav-item {
        flex-direction: column;
        padding: 10px 15px;
        font-size: 0.75em;
        gap: 5px;
        transform: none !important;
    }
    
    .nav-item .icon {
        font-size: 1.5em;
        margin-right: 0;
    }
    
    .nav-item .text {
        font-size: 0.9em;
    }
    
    .user-info {
        display: none;
    }
    
    .main-content {
        padding: 15px;
        padding-bottom: 80px;
    }
}

@media (max-width: 480px) {
    .nav-item {
        padding: 8px 10px;
        font-size: 0.7em;
    }
    
    .nav-item .icon {
        font-size: 1.3em;
    }
}
</style>
