import axios from 'axios';

const api = axios.create({
    // Set VITE_API_URL to use another backend, e.g. http://localhost:5000/api
    baseURL: import.meta.env.VITE_API_URL || 'https://momentumed.onrender.com/api',
});

api.interceptors.request.use((config) => {
    const user = JSON.parse(localStorage.getItem('momentum_user'));
    if (user && user.token) {
        config.headers.Authorization = `Bearer ${user.token}`;
    }
    return config;
});

export default api;