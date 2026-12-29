/* eslint-disable react-refresh/only-export-components -- context and provider live together */
import { createContext, useState } from 'react';
import api from '../services/api';

export const AuthContext = createContext();

const readStoredUser = () => {
    try {
        return JSON.parse(localStorage.getItem('momentum_user'));
    } catch {
        localStorage.removeItem('momentum_user');
        return null;
    }
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(readStoredUser);

    const login = async (email, password) => {
        const { data } = await api.post('/auth/login', { email, password });
        setUser(data);
        localStorage.setItem('momentum_user', JSON.stringify(data));
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('momentum_user');
    };

    return (
        <AuthContext.Provider value={{ user, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};
