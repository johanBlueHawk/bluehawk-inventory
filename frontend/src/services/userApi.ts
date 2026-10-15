import { User, UserCreateInput, UserUpdateInput } from '../types';
import { API_BASE, getHeaders, readJson } from './http';

/** Llamadas de administración de cuentas. */
export const userApi = {
  /** Lista las cuentas. Devuelve todos los usuarios. */
  async getUsers(): Promise<User[]> {
    const res = await fetch(`${API_BASE}/users/`, {
      headers: getHeaders()
    });
    return readJson<User[]>(res, 'Error al obtener usuarios');
  },

  /** Crea una cuenta. Devuelve el usuario nuevo. */
  async createUser(userData: UserCreateInput): Promise<User> {
    const res = await fetch(`${API_BASE}/users/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getHeaders()
      },
      body: JSON.stringify(userData)
    });
    return readJson<User>(res, 'Error al registrar usuario');
  },

  /** Actualiza una cuenta. Devuelve el usuario guardado. */
  async updateUser(userId: number, userData: UserUpdateInput): Promise<User> {
    const res = await fetch(`${API_BASE}/users/${userId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getHeaders()
      },
      body: JSON.stringify(userData)
    });
    return readJson<User>(res, 'Error al actualizar usuario');
  },

  /** Desactiva una cuenta. Devuelve el mensaje y el id. */
  async deleteUser(userId: number): Promise<{ message: string; id: number }> {
    const res = await fetch(`${API_BASE}/users/${userId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return readJson<{ message: string; id: number }>(res, 'Error al desactivar usuario');
  },
};
