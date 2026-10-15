import { DashboardStats, LabelParseResponse } from '../types';
import { API_BASE, getHeaders, readJson, throwIfNotOk } from './http';

/** Llamadas de tablero, fotos, CSV, lectura de etiquetas y datos de demostración. */
export const dataApi = {
  /** Pide los contadores del tablero. Devuelve métricas, categorías y actividad reciente. */
  async getDashboardStats(): Promise<DashboardStats> {
    const res = await fetch(`${API_BASE}/stats/dashboard`, {
      headers: getHeaders()
    });
    return readJson<DashboardStats>(res, 'Error cargando métricas del dashboard');
  },

  /** Sube una foto del artículo. Devuelve la foto guardada. */
  async uploadPhoto(assetId: number, file: File, caption?: string, isPrimary = false): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);
    if (caption) formData.append('caption', caption);
    formData.append('is_primary', isPrimary.toString());

    const res = await fetch(`${API_BASE}/photos/upload/${assetId}`, {
      method: 'POST',
      headers: getHeaders(),
      body: formData
    });
    return readJson(res, 'Error al subir foto');
  },

  /** Arma la URL de descarga CSV, con el token en la query. Devuelve esa URL. */
  getExportCsvUrl(): string {
    const token = localStorage.getItem('bh_token');
    return `${API_BASE}/data/export/csv${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  },

  /** Descarga el inventario en CSV. Devuelve el archivo como blob. */
  async exportCsv(): Promise<Blob> {
    const res = await fetch(`${API_BASE}/data/export/csv`, {
      headers: getHeaders()
    });
    await throwIfNotOk(res, 'Error al exportar inventario en CSV');
    return res.blob();
  },

  /** Envía un CSV para importar artículos. Devuelve cuántos se crearon y cuántos se omitieron. */
  async importCsv(file: File): Promise<{ message: string; imported_count: number; skipped_duplicates: number }> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE}/data/import/csv`, {
      method: 'POST',
      headers: getHeaders(),
      body: formData
    });
    return readJson<{ message: string; imported_count: number; skipped_duplicates: number }>(res, 'Error importando archivo CSV');
  },

  /** Pide la lectura de una etiqueta, con texto y foto opcional. Devuelve la ficha sugerida. */
  async parseLabel(rawText: string, imageDataUrl?: string): Promise<LabelParseResponse> {
    const res = await fetch(`${API_BASE}/ai/parse-label`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getHeaders()
      },
      body: JSON.stringify({ raw_text: rawText, image_data_url: imageDataUrl })
    });
    return readJson<LabelParseResponse>(res, 'No se pudo analizar la etiqueta. Revisa la foto o vuelve a iniciar sesión.');
  },

  /** Borra los artículos de demostración. Devuelve cuántos se eliminaron. */
  async cleanDemoAssets(): Promise<{ message: string; deleted_count: number }> {
    const res = await fetch(`${API_BASE}/data/clean-demo-assets`, {
      method: 'POST',
      headers: getHeaders()
    });
    return readJson<{ message: string; deleted_count: number }>(res, 'Error al limpiar datos demo');
  },

  /** Restaura el catálogo de demostración. Devuelve el mensaje de confirmación. */
  async restoreDemoAssets(): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/data/restore-demo-assets`, {
      method: 'POST',
      headers: getHeaders()
    });
    return readJson<{ message: string }>(res, 'Error al restaurar catálogo demo');
  },
};
