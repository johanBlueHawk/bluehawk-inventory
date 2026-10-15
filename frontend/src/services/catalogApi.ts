import {
  Category,
  CategoryCreateInput,
  CategoryUpdateInput,
  Location,
  LocationCreateInput,
  LocationUpdateInput
} from '../types';
import { API_BASE, getHeaders, readJson } from './http';

/** Llamadas del catálogo: categorías y ubicaciones. */
export const catalogApi = {
  /** Lista las categorías. Devuelve el catálogo completo. */
  async getCategories(): Promise<Category[]> {
    const res = await fetch(`${API_BASE}/categories/`, {
      headers: getHeaders()
    });
    return readJson<Category[]>(res, 'Error cargando categorías');
  },

  /** Crea una categoría. Devuelve la categoría guardada. */
  async createCategory(data: CategoryCreateInput): Promise<Category> {
    const res = await fetch(`${API_BASE}/categories/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getHeaders()
      },
      body: JSON.stringify(data)
    });
    return readJson<Category>(res, 'Error al crear la categoría');
  },

  /** Actualiza una categoría por id. Devuelve la categoría guardada. */
  async updateCategory(id: number, data: CategoryUpdateInput): Promise<Category> {
    const res = await fetch(`${API_BASE}/categories/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getHeaders()
      },
      body: JSON.stringify(data)
    });
    return readJson<Category>(res, 'Error al actualizar la categoría');
  },

  /** Elimina una categoría por id. Devuelve el mensaje y el id. */
  async deleteCategory(id: number): Promise<{ message: string; id: number }> {
    const res = await fetch(`${API_BASE}/categories/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return readJson<{ message: string; id: number }>(res, 'Error al eliminar la categoría');
  },

  /** Lista las ubicaciones. Devuelve todas las rutas registradas. */
  async getLocations(): Promise<Location[]> {
    const res = await fetch(`${API_BASE}/locations/`, {
      headers: getHeaders()
    });
    return readJson<Location[]>(res, 'Error cargando ubicaciones');
  },

  /** Registra una ubicación. Devuelve la ubicación guardada. */
  async createLocation(data: LocationCreateInput): Promise<Location> {
    const res = await fetch(`${API_BASE}/locations/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getHeaders()
      },
      body: JSON.stringify(data)
    });
    return readJson<Location>(res, 'Error al crear la ubicación');
  },

  /** Actualiza una ubicación por id. Devuelve la ubicación guardada. */
  async updateLocation(id: number, data: LocationUpdateInput): Promise<Location> {
    const res = await fetch(`${API_BASE}/locations/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getHeaders()
      },
      body: JSON.stringify(data)
    });
    return readJson<Location>(res, 'Error al actualizar la ubicación');
  },

  /** Elimina una ubicación por id. Devuelve el mensaje y el id. */
  async deleteLocation(id: number): Promise<{ message: string; id: number }> {
    const res = await fetch(`${API_BASE}/locations/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return readJson<{ message: string; id: number }>(res, 'Error al eliminar la ubicación');
  },
};
