import {
  User
} from '../types';
import { API_BASE, getHeaders, readJson } from './http';

/** Llamadas de sesión: login y usuario actual. */
export const authApi = {
  /** Envía usuario y contraseña y guarda el token. Devuelve el token y el usuario. */
  async login(username: string, password: string): Promise<{ access_token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await readJson<{ access_token: string; user: User }>(res, 'Error al iniciar sesión');
    localStorage.setItem('bh_token', data.access_token);
    return data;
  },

  /** Pide la cuenta de la sesión actual. Devuelve el usuario, o falla si el token no vale. */
  async getMe(): Promise<User> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getHeaders()
    });
    return readJson<User>(res, 'No autenticado');
  },
};
