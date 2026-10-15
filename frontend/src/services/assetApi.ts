import { Asset } from '../types';
import { API_BASE, getHeaders, readJson } from './http';

/** Llamadas del inventario: listado, ficha, alta, edición y baja. */
export const assetApi = {
  /** Lista artículos con los filtros indicados. Devuelve el arreglo de fichas. */
  async getAssets(params?: {
    query?: string;
    category_id?: number;
    location_id?: number;
    status?: string;
    sort_by?: string;
  }): Promise<Asset[]> {
    const url = new URL(`${window.location.origin}${API_BASE}/assets/`);
    if (params) {
      if (params.query) url.searchParams.append('query', params.query);
      if (params.category_id) url.searchParams.append('category_id', params.category_id.toString());
      if (params.location_id) url.searchParams.append('location_id', params.location_id.toString());
      if (params.status && params.status !== 'Todos') url.searchParams.append('status', params.status);
      if (params.sort_by) url.searchParams.append('sort_by', params.sort_by);
    }
    const res = await fetch(url.toString(), {
      headers: getHeaders()
    });
    return readJson<Asset[]>(res, 'Error cargando inventario');
  },

  /** Carga una ficha por id. Devuelve el artículo. */
  async getAsset(id: number): Promise<Asset> {
    const res = await fetch(`${API_BASE}/assets/${id}`, {
      headers: getHeaders()
    });
    return readJson<Asset>(res, 'Artículo no encontrado');
  },

  /** Busca una ficha por código interno BH. Devuelve el artículo. */
  async getAssetByCode(code: string): Promise<Asset> {
    const res = await fetch(`${API_BASE}/assets/code/${encodeURIComponent(code.trim())}`, {
      headers: getHeaders()
    });
    return readJson<Asset>(res, 'Equipo no encontrado');
  },

  /** Pregunta si una serie ya existe. Devuelve el resultado y, si existe, el artículo dueño. */
  async checkSerial(serial: string, excludeId?: number): Promise<{ exists: boolean; asset_id?: number; internal_code?: string; name?: string }> {
    let url = `${API_BASE}/assets/check-serial/${encodeURIComponent(serial)}`;
    if (excludeId) url += `?exclude_id=${excludeId}`;
    const res = await fetch(url, { headers: getHeaders() });
    if (!res.ok) return { exists: false };
    return res.json();
  },

  /** Registra un artículo. Devuelve la ficha creada. */
  async createAsset(data: Partial<Asset>): Promise<Asset> {
    const res = await fetch(`${API_BASE}/assets/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getHeaders()
      },
      body: JSON.stringify(data)
    });
    return readJson<Asset>(res, 'Error al registrar artículo');
  },

  /** Guarda cambios de un artículo. Devuelve la ficha actualizada. */
  async updateAsset(id: number, data: Partial<Asset>): Promise<Asset> {
    const res = await fetch(`${API_BASE}/assets/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getHeaders()
      },
      body: JSON.stringify(data)
    });
    return readJson<Asset>(res, 'Error al actualizar artículo');
  },

  /** Retira o desecha un artículo con un motivo. Devuelve la ficha con el estado nuevo. */
  async retireAsset(id: number, action: 'Retirado' | 'Desechado', reason: string): Promise<Asset> {
    const url = `${API_BASE}/assets/${id}/retire?action=${encodeURIComponent(action)}&reason=${encodeURIComponent(reason)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: getHeaders()
    });
    return readJson<Asset>(res, 'Error al retirar artículo');
  },
};
