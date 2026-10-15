import React, { useState, useRef } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  X, 
  Download, 
  Upload, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertCircle, 
  Loader2 
} from 'lucide-react';

interface ImportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: () => void;
}

export const ImportExportModal: React.FC<ImportExportModalProps> = ({
  isOpen,
  onClose,
  onImportComplete
}) => {
  if (!isOpen) return null;

  const { canEdit, isAdmin } = useAuth();
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadCsv = async () => {
    try {
      setExporting(true);
      setErrorMessage(null);
      const blob = await api.exportCsv();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
      link.setAttribute('download', `inventario_bluehawk_${dateStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al descargar el archivo CSV');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadSample = () => {
    const sampleCsv = `\ufeffNombre,Categoria,Marca,Modelo,Numero de Serie,Direccion MAC,Ubicacion,Estado,Asignado A,Notas
Switch Distribucion 24P,Switches,Cisco,CBS350-24T,DNI23049182,00:1A:2B:3C:4D:5E,Blue Hawk > Piso 2 > Sala de servidores > Rack 01,Activo,Soporte Red,Switch secundario
Access Point Pasillo 2,Access points,Ubiquiti,UniFi U6-Lite,70A741001122,70:A7:41:00:11:22,Blue Hawk > Piso 1 > Pasillo Central > Techo,Activo,Red WiFi,Alimentado por PoE`;

    const blob = new Blob([sampleCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'plantilla_inventario_bluehawk.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImporting(true);
      setErrorMessage(null);
      setResultMessage(null);

      try {
        const res = await api.importCsv(file);
        setResultMessage(res.message);
        onImportComplete();
      } catch (err: any) {
        setErrorMessage(err.message || 'Error al importar archivo CSV');
      } finally {
        setImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-bh-navy/60 ios-backdrop animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-ios overflow-hidden border border-bh-line my-8 animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 bg-bh-soft border-b border-bh-line flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-bh-blue" />
            <h3 className="text-base font-bold text-bh-navy">Importar / Exportar Datos</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white hover:bg-bh-line flex items-center justify-center text-bh-muted hover:text-bh-ink transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          
          {/* Notifications */}
          {resultMessage && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{resultMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Export Section */}
          <div className="p-4 rounded-2xl bg-bh-soft border border-bh-line space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-bh-navy">Exportar Inventario</span>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">CSV / Excel</span>
            </div>
            <p className="text-xs text-bh-muted leading-relaxed">
              Descarga una copia completa en formato CSV estructurado con codificación UTF-8 compatible con Microsoft Excel, Google Sheets y LibreOffice.
            </p>
            <button
              onClick={handleDownloadCsv}
              disabled={exporting}
              className="w-full py-2.5 px-4 rounded-full text-xs font-bold text-white bg-bh-navy hover:bg-bh-deep shadow-sm flex items-center justify-center gap-2 ios-press disabled:opacity-60 cursor-pointer"
            >
              {exporting ? (
                <Loader2 className="w-4 h-4 animate-spin text-bh-sky" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{exporting ? 'Generando archivo CSV...' : 'Descargar Inventario Completo (.CSV)'}</span>
            </button>
          </div>

          {/* Import Section */}
          <div className="p-4 rounded-2xl bg-bh-soft border border-bh-line space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-bh-navy">Importación Masiva</span>
              <button
                onClick={handleDownloadSample}
                className="text-[11px] font-semibold text-bh-blue hover:underline"
              >
                Descargar Plantilla Demo
              </button>
            </div>
            <p className="text-xs text-bh-muted leading-relaxed">
              Sube un archivo CSV con columnas de Nombre, Categoría, Serial y Ubicación. Los seriales repetidos se omitirán automáticamente.
            </p>

            {canEdit ? (
              <div>
                <label className="cursor-pointer w-full py-2.5 px-4 rounded-full text-xs font-bold text-bh-navy bg-white hover:bg-bh-soft border border-bh-line shadow-xs flex items-center justify-center gap-2 transition-colors">
                  {importing ? (
                    <Loader2 className="w-4 h-4 animate-spin text-bh-blue" />
                  ) : (
                    <Upload className="w-4 h-4 text-bh-blue" />
                  )}
                  <span>{importing ? 'Procesando archivo CSV...' : 'Seleccionar Archivo CSV para Importar'}</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv, text/csv"
                    onChange={handleFileChange}
                    disabled={importing}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <p className="text-xs text-rose-600 italic">
                Solo administradores y encargados de inventario tienen permisos de importación masiva.
              </p>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
