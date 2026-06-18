import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import { createPinia } from 'pinia';
import axios from 'axios';

import App from './App.vue';
import Login from './views/Login.vue';
import Dashboard from './views/Dashboard.vue';
import Clients from './views/Clients.vue';
import Appointments from './views/Appointments.vue';
import ClientProfile from './views/ClientProfile.vue';
import Procedures from './views/Procedures.vue';
import DayView from './views/DayView.vue';

// Configure axios defaults for production
// In development, Vite proxy handles /api requests
axios.defaults.baseURL = '/api';

// Add interceptor for auth token
axios.interceptors.request.use(config => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, error => {
    return Promise.reject(error);
});

// Create router
const router = createRouter({
    history: createWebHistory(),
    routes: [
        { path: '/login', component: Login },
        { path: '/', component: Dashboard, meta: { requiresAuth: true } },
        { path: '/clients', component: Clients, meta: { requiresAuth: true } },
        { path: '/appointments', component: Appointments, meta: { requiresAuth: true } },
        { path: '/procedures', component: Procedures, meta: { requiresAuth: true } },
        { path: '/day/:date', component: DayView, meta: { requiresAuth: true } },
        { path: '/clients/:id', component: ClientProfile, meta: { requiresAuth: true } },
    ]
});

// Navigation guard for authentication
router.beforeEach((to, from, next) => {
    const token = localStorage.getItem('token');
    
    if (to.meta.requiresAuth && !token) {
        next('/login');
    } else if (to.path === '/login' && token) {
        next('/');
    } else {
        next();
    }
});

// Create app
const app = createApp(App);

// Use plugins
app.use(createPinia());
app.use(router);

// Mount app
app.mount('#app');
