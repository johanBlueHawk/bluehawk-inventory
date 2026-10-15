import React, { useState, useRef } from 'react';
import { Asset, AssetStatus } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  X, 
  MapPin, 
  Tag, 
  Calendar, 
  ShieldCheck, 
  User as UserIcon, 
  Camera, 
  Upload, 
  Edit3, 
  Trash2, 
  Clock, 
  Copy, 
  Check, 
  ExternalLink,
  AlertTriangle,
  Loader2,
  ImageOff,
  Printer,
  QrCode
} from 'lucide-react';
import { PrintLabelModal } from '../qr/PrintLabelModal';

interface AssetDetailModalProps {
  asset: Asset | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (asset: Asset) => void;
  onUpdateSuccess: (updated: Asset) => void;
}

export const AssetDetailModal: React.FC<AssetDetailModalProps> = ({
  asset,
  isOpen,
  onClose,
  onEdit,
  onUpdateSuccess
}) => {
  if (!isOpen || !asset) return null;

  const { canEdit, canRetire } = useAuth();
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [retireConfirmOpen, setRetireConfirmOpen] = useState(false);
  const [retireAction, setRetireAction] = useState<'Retirado' | 'Desechado'>('Retirado');
  const [retireReason, setRetireReason] = useState('Baja operativa del equipo');
  const [retiring, setRetiring] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const validPhotos = (asset.photos || []).filter(
    p => !p.file_path.includes('default-asset') && !p.file_path.includes('bluehawk-logo')
  );

  const copyText = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleAddPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setUploadingPhoto(true);
      try {
        await api.uploadPhoto(asset.id, file, `Foto adicional de ${asset.name}`);
        const fresh = await api.getAsset(asset.id);
        onUpdateSuccess(fresh);
      } catch (err: any) {
        alert(err.message || 'Error al subir la fotografía');
      } finally {
        setUploadingPhoto(false);
      }
    }
  };

  const handleRetire = async () => {
    setRetiring(true);
    try {
      const updated = await api.retireAsset(asset.id, retireAction, retireReason);
      onUpdateSuccess(updated);
      setRetireConfirmOpen(false);
      onClose();
    } catch (err: any) {
      alert(err.message || 'Error al retirar el artículo');
    } finally {
      setRetiring(false);
    }
  };

  const getStatusBadge = (st: AssetStatus) => {
    switch (st) {
      case 'Activo':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'En almacén':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Asignado':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'En reparación':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Dañado':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Nuevo':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-bh-navy/60 ios-backdrop animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-ios overflow-hidden border border-bh-line my-8 animate-in zoom-in-95 duration-200">
        
        {/* Top Header */}
        <div className="px-6 py-4 bg-bh-soft border-b border-bh-line flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="font-mono font-bold text-sm sm:text-base text-bh-deep">{asset.internal_code}</span>
            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold border ${getStatusBadge(asset.status)}`}>
              {asset.status}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPrintModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-bh-navy bg-white hover:bg-bh-line border border-bh-line transition-colors shadow-xs"
              title="Generar e imprimir etiqueta adhesiva con código QR"
            >
              <Printer className="w-3.5 h-3.5 text-bh-blue" />
              <span>Etiqueta QR</span>
            </button>

            {canEdit && (
              <button
                onClick={() => {
                  onClose();
                  onEdit(asset);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-bh-navy bg-white hover:bg-bh-line border border-bh-line transition-colors shadow-xs"
              >
                <Edit3 className="w-3.5 h-3.5 text-bh-blue" />
                <span>Editar</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white hover:bg-bh-line flex items-center justify-center text-bh-muted hover:text-bh-ink transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          
          {/* Main Title & Photos Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Photo Gallery Column */}
            <div className="md:col-span-1 space-y-2">
              <div className="aspect-square rounded-2xl bg-bh-soft border border-bh-line overflow-hidden flex items-center justify-center relative group">
                {validPhotos.length > 0 ? (
                  <img
                    src={validPhotos[activePhotoIndex]?.file_path || validPhotos[0].file_path}
                    alt={asset.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-6 text-center w-full h-full bg-gradient-to-b from-bh-soft to-bh-line/30">
                    <div className="w-14 h-14 rounded-2xl bg-white/80 border border-bh-line shadow-xs flex items-center justify-center mb-2.5">
                      <ImageOff className="w-7 h-7 text-bh-muted/70" />
                    </div>
                    <span className="text-xs font-black uppercase tracking-wider text-bh-navy">SIN IMAGEN</span>
                    <span className="text-[10px] text-bh-muted font-medium mt-0.5">Equipo sin fotografía registrada</span>
                  </div>
                )}
              </div>

              {/* Photo thumbnails if multiple */}
              {validPhotos.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {validPhotos.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setActivePhotoIndex(idx)}
                      className={`w-12 h-12 rounded-xl overflow-hidden border-2 transition-all shrink-0 ${
                        activePhotoIndex === idx ? 'border-bh-blue scale-105 shadow-sm' : 'border-bh-line opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={p.file_path}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Add Photo Button */}
              {canEdit && (
                <div>
                  <label className="cursor-pointer w-full py-2 px-3 rounded-full text-xs font-semibold text-bh-navy bg-bh-soft hover:bg-bh-line border border-bh-line flex items-center justify-center gap-1.5 transition-colors">
                    {uploadingPhoto ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-bh-blue" />
                    ) : (
                      <Camera className="w-3.5 h-3.5 text-bh-blue" />
                    )}
                    <span>{uploadingPhoto ? 'Subiendo...' : '+ Agregar Foto'}</span>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleAddPhoto}
                      disabled={uploadingPhoto}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Info Column */}
            <div className="md:col-span-2 space-y-4">
              <div>
                <span className="text-xs font-semibold text-bh-blue uppercase tracking-wider">
                  {asset.category?.name || 'Equipo'}
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-bh-navy mt-0.5">
                  {asset.name}
                </h2>
                {asset.description && (
                  <p className="text-xs sm:text-sm text-bh-ink/90 mt-1 leading-relaxed">
                    {asset.description}
                  </p>
                )}
              </div>

              {/* Specifications Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-bh-soft/80 border border-bh-line">
                <div>
                  <span className="text-[10px] font-semibold text-bh-muted uppercase tracking-wider block">Marca</span>
                  <span className="text-xs font-bold text-bh-navy">{asset.brand || '—'}</span>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-bh-muted uppercase tracking-wider block">Modelo</span>
                  <span className="text-xs font-bold text-bh-navy">{asset.model || '—'}</span>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-bh-muted uppercase tracking-wider block">Categoría</span>
                  <span className="text-xs font-bold text-bh-navy">{asset.category?.name || '—'}</span>
                </div>

                {/* Serial */}
                <div className="col-span-1 sm:col-span-2">
                  <span className="text-[10px] font-semibold text-bh-muted uppercase tracking-wider block">Número de Serie</span>
                  {asset.serial_number ? (
                    <div className="flex items-center gap-1 text-xs font-mono font-bold text-bh-deep">
                      <span>{asset.serial_number}</span>
                      <button
                        onClick={() => copyText(asset.serial_number!, 'serial')}
                        title="Copiar serial"
                        className="text-bh-muted hover:text-bh-blue p-0.5"
                      >
                        {copiedField === 'serial' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-bh-muted italic">Sin serial</span>
                  )}
                </div>

                {/* MAC */}
                <div>
                  <span className="text-[10px] font-semibold text-bh-muted uppercase tracking-wider block">Dirección MAC</span>
                  {asset.mac_address ? (
                    <div className="flex items-center gap-1 text-xs font-mono font-bold text-bh-deep">
                      <span>{asset.mac_address}</span>
                      <button
                        onClick={() => copyText(asset.mac_address!, 'mac')}
                        title="Copiar MAC"
                        className="text-bh-muted hover:text-bh-blue p-0.5"
                      >
                        {copiedField === 'mac' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-bh-muted italic">N/A</span>
                  )}
                </div>
              </div>

              {/* Location & Custody Box */}
              <div className="p-4 rounded-2xl bg-white border border-bh-line space-y-2">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-bh-blue shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-bh-muted block">Ubicación Física en Edificio</span>
                    <p className="text-xs font-bold text-bh-navy">
                      {asset.location?.full_path || 'No especificada'}
                    </p>
                  </div>
                </div>

                {asset.assigned_to && (
                  <div className="flex items-center gap-2 pt-2 border-t border-bh-line/60">
                    <UserIcon className="w-4 h-4 text-bh-blue shrink-0" />
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-bh-muted block">Responsable Asignado</span>
                      <p className="text-xs font-bold text-bh-navy">{asset.assigned_to}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Quick QR Card */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-bh-soft border border-bh-line/80">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-white border border-bh-line flex items-center justify-center text-bh-blue shadow-xs">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-bh-navy block">Código QR y Etiqueta Adhesiva</span>
                    <span className="text-[10px] text-bh-muted font-medium">Genera la etiqueta adhesiva física para el chasis</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPrintModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-bh-blue bg-white border border-bh-sky/50 hover:bg-bh-blue hover:text-white transition-all shadow-xs"
                >
                  Ver Etiqueta
                </button>
              </div>

              {/* Purchase and Warranty */}
              {(asset.purchase_date || asset.warranty_expiry || asset.supplier) && (
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {asset.purchase_date && (
                    <div className="p-2.5 rounded-xl bg-bh-soft border border-bh-line">
                      <span className="text-[10px] text-bh-muted block">Compra</span>
                      <span className="font-semibold text-bh-navy">{asset.purchase_date}</span>
                    </div>
                  )}
                  {asset.warranty_expiry && (
                    <div className="p-2.5 rounded-xl bg-bh-soft border border-bh-line">
                      <span className="text-[10px] text-bh-muted block">Garantía</span>
                      <span className="font-semibold text-bh-navy">{asset.warranty_expiry}</span>
                    </div>
                  )}
                  {asset.supplier && (
                    <div className="p-2.5 rounded-xl bg-bh-soft border border-bh-line">
                      <span className="text-[10px] text-bh-muted block">Proveedor</span>
                      <span className="font-semibold text-bh-navy truncate block">{asset.supplier}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Notes */}
              {asset.notes && (
                <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs">
                  <span className="font-bold text-amber-900 block mb-0.5">Observaciones Técnicas:</span>
                  <p className="text-amber-800 leading-relaxed">{asset.notes}</p>
                </div>
              )}

            </div>
          </div>

          {/* Audit History Timeline */}
          <div className="pt-4 border-t border-bh-line">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-bh-blue" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-bh-navy">
                  Historial de Modificaciones y Trazabilidad ({asset.audit_logs?.length || 0})
                </h4>
              </div>
              <span className="text-[10px] text-bh-muted">Conforme a política de auditoría</span>
            </div>

            <div className="space-y-2">
              {asset.audit_logs && asset.audit_logs.length > 0 ? (
                asset.audit_logs.map((log) => (
                  <div key={log.id} className="p-3 rounded-2xl bg-bh-soft border border-bh-line/80 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        log.action === 'CREATE' ? 'bg-emerald-100 text-emerald-800' :
                        log.action === 'STATUS_CHANGE' ? 'bg-amber-100 text-amber-800' :
                        log.action === 'RETIRE' ? 'bg-rose-100 text-rose-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {log.action}
                      </span>
                      <span className="font-semibold text-bh-navy">{log.field_name}:</span>
                      <span className="text-bh-ink">{log.new_value}</span>
                    </div>
                    <div className="text-[10px] text-bh-muted flex items-center gap-2">
                      <span className="font-semibold">{log.user_name}</span>
                      <span>•</span>
                      <span>{new Date(log.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-bh-muted italic">Sin eventos registrados.</p>
              )}
            </div>
          </div>

          {/* Destructive Actions (Retire / Dispose) */}
          {canRetire && asset.status !== 'Retirado' && asset.status !== 'Desechado' && (
            <div className="pt-4 border-t border-bh-line flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-bh-navy">Baja o Retiro del Inventario</p>
                <p className="text-[11px] text-bh-muted">Cambia el estado a Retirado o Desechado con registro de auditoría.</p>
              </div>

              {!retireConfirmOpen ? (
                <button
                  onClick={() => setRetireConfirmOpen(true)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Retirar Artículo</span>
                </button>
              ) : (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 space-y-2 max-w-sm">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span className="text-xs font-bold text-rose-800">¿Confirmar baja operativa?</span>
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={retireAction}
                      onChange={(e) => setRetireAction(e.target.value as any)}
                      className="px-2 py-1 rounded-xl bg-white border border-rose-300 text-xs font-medium"
                    >
                      <option value="Retirado">Retirado (Fuera de servicio)</option>
                      <option value="Desechado">Desechado (Reciclaje/Baja definitiva)</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    value={retireReason}
                    onChange={(e) => setRetireReason(e.target.value)}
                    placeholder="Motivo del retiro..."
                    className="w-full px-2.5 py-1 rounded-xl bg-white border border-rose-300 text-xs"
                  />
                  <div className="flex gap-2 justify-end pt-1">
                    <button
                      onClick={() => setRetireConfirmOpen(false)}
                      className="px-3 py-1 rounded-full text-xs text-bh-muted hover:text-bh-ink"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleRetire}
                      disabled={retiring}
                      className="px-3 py-1 rounded-full text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 shadow-xs"
                    >
                      {retiring ? 'Procesando...' : 'Confirmar Retiro'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

      </div>

      {printModalOpen && (
        <PrintLabelModal
          asset={asset}
          onClose={() => setPrintModalOpen(false)}
        />
      )}
    </div>
  );
};
