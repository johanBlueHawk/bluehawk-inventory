import React, { useState, useRef } from 'react';
import { Category, Location, AssetStatus, Asset, LabelParseResponse } from '../../types';
import { api } from '../../services/api';
import Tesseract from 'tesseract.js';
import { prepareLabelImage } from '../../services/labelImage';
import { 
  X, 
  Camera, 
  Upload, 
  AlertCircle, 
  Check, 
  Loader2, 
  MapPin, 
  Sparkles,
  Layers,
  Tag,
  ScanLine,
  FileText,
  CheckCircle2,
  HelpCircle
} from 'lucide-react';

interface AssetFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  locations: Location[];
  onSuccess: (newAsset: Asset) => void;
  editAsset?: Asset | null;
}

export const AssetFormModal: React.FC<AssetFormModalProps> = ({
  isOpen,
  onClose,
  categories,
  locations,
  onSuccess,
  editAsset
}) => {
  if (!isOpen) return null;

  const isEditing = !!editAsset && typeof editAsset.id === 'number';

  const [name, setName] = useState(editAsset?.name || '');
  const [categoryId, setCategoryId] = useState<number>(editAsset?.category_id || (categories[0]?.id || 1));
  const [description, setDescription] = useState(editAsset?.description || '');
  const [brand, setBrand] = useState(editAsset?.brand || '');
  const [model, setModel] = useState(editAsset?.model || '');
  const [serialNumber, setSerialNumber] = useState(editAsset?.serial_number || '');
  const [macAddress, setMacAddress] = useState(editAsset?.mac_address || '');
  const [locationId, setLocationId] = useState<number>(editAsset?.location_id || (locations[0]?.id || 1));
  const [status, setStatus] = useState<AssetStatus>(editAsset?.status || 'Activo');
  const [assignedTo, setAssignedTo] = useState(editAsset?.assigned_to || '');
  const [purchaseDate, setPurchaseDate] = useState(editAsset?.purchase_date || '');
  const [warrantyExpiry, setWarrantyExpiry] = useState(editAsset?.warranty_expiry || '');
  const [supplier, setSupplier] = useState(editAsset?.supplier || '');
  const [notes, setNotes] = useState(editAsset?.notes || '');

  // Photo capture state
  const [selectedPhotoFile, setSelectedPhotoFile] = useState<File | null>(null);
  const validInitialPhoto = editAsset?.photos?.find(
    p => !p.file_path.includes('default-asset') && !p.file_path.includes('bluehawk-logo')
  );
  const [photoPreview, setPhotoPreview] = useState<string | null>(
    validInitialPhoto ? validInitialPhoto.file_path : null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Duplicate serial validation state
  const [serialWarning, setSerialWarning] = useState<string | null>(null);
  const [checkingSerial, setCheckingSerial] = useState(false);

  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // AI & OCR Label Assistant State
  const [analyzingOcr, setAnalyzingOcr] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<string>('');
  const [aiSuggestion, setAiSuggestion] = useState<LabelParseResponse | null>(null);
  const [showManualTextInput, setShowManualTextInput] = useState(false);
  const [manualLabelText, setManualLabelText] = useState('');
  const [appliedSuggestion, setAppliedSuggestion] = useState(false);

  const handleAnalyzeLabel = async (source?: File | string) => {
    setAnalyzingOcr(true);
    setOcrProgress('Iniciando escáner...');
    setErrorMessage(null);

    try {
      let rawText = '';
      if (typeof source === 'string') {
        rawText = source;
      } else if (source instanceof File) {
        setOcrProgress('Leyendo marca, modelo y serie con Vision...');
        const image = await prepareLabelImage(source);
        const visionResponse = await api.parseLabel('', image);
        if (visionResponse.recognition_source === 'openai_vision') {
          setAiSuggestion(visionResponse);
          setAppliedSuggestion(false);
          if (visionResponse.recognition_warning) setErrorMessage(visionResponse.recognition_warning);
          return;
        }
        setErrorMessage(`${visionResponse.recognition_warning || 'Vision no está disponible.'} Usando OCR local; revisa los datos.`);
        setOcrProgress('Leyendo texto de etiqueta con OCR en el navegador...');
        try {
          const { data } = await Tesseract.recognize(source, 'eng', {
            logger: (m) => {
              if (m.status === 'recognizing text') {
                const pct = Math.round((m.progress || 0) * 100);
                setOcrProgress(`Leyendo texto de la placa: ${pct}%`);
              }
            }
          });
          rawText = data.text;
        } catch (ocrErr) {
          console.warn('OCR error in browser:', ocrErr);
          setShowManualTextInput(true);
          setErrorMessage('No se pudo procesar la imagen con OCR local. Ingresa el texto o serial manualmente en el campo inferior.');
          return;
        }
      } else if (selectedPhotoFile) {
        return handleAnalyzeLabel(selectedPhotoFile);
      } else {
        setShowManualTextInput(true);
        return;
      }

      if (!rawText || !rawText.trim()) {
        setErrorMessage('No se encontró texto reconocible en la foto. Intenta con una toma más cercana de la etiqueta o pega el texto.');
        setShowManualTextInput(true);
        return;
      }

      setOcrProgress('Consultando Asistente IA y comprobando duplicados...');
      const response = await api.parseLabel(rawText);
      setAiSuggestion(response);
      setAppliedSuggestion(false);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error procesando la etiqueta.');
    } finally {
      setAnalyzingOcr(false);
      setOcrProgress('');
    }
  };

  const handleApplyAiSuggestion = () => {
    if (!aiSuggestion) return;
    if (aiSuggestion.brand) setBrand(aiSuggestion.brand);
    if (aiSuggestion.model) setModel(aiSuggestion.model);
    if (aiSuggestion.serial_number) {
      setSerialNumber(aiSuggestion.serial_number);
      if (aiSuggestion.duplicate_warning) {
        setSerialWarning(aiSuggestion.duplicate_warning);
      } else {
        setSerialWarning(null);
      }
    }
    if (aiSuggestion.mac_address) setMacAddress(aiSuggestion.mac_address);
    if (aiSuggestion.suggested_category_id) {
      setCategoryId(aiSuggestion.suggested_category_id);
    }
    if (aiSuggestion.suggested_name) {
      // If user hasn't typed a custom name or it's empty, apply suggested name
      if (!name.trim()) {
        setName(aiSuggestion.suggested_name);
      }
    }
    setAppliedSuggestion(true);
  };

  const handleSerialBlur = async () => {
    if (!serialNumber.trim()) {
      setSerialWarning(null);
      return;
    }
    setCheckingSerial(true);
    try {
      const res = await api.checkSerial(serialNumber.trim(), editAsset?.id);
      if (res.exists) {
        setSerialWarning(`El serial '${serialNumber}' ya existe en el artículo ${res.internal_code} (${res.name})`);
      } else {
        setSerialWarning(null);
      }
    } catch {
      // ignore
    } finally {
      setCheckingSerial(false);
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedPhotoFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        setPhotoPreview(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMessage('El nombre del artículo es obligatorio');
      return;
    }
    if (serialWarning) {
      setErrorMessage('No se puede guardar: el número de serie está duplicado.');
      return;
    }

    setSaving(true);
    setErrorMessage(null);

    try {
      const payload: Partial<Asset> = {
        name: name.trim(),
        description,
        category_id: categoryId,
        brand,
        model,
        serial_number: serialNumber.trim() || undefined,
        mac_address: macAddress.trim() || undefined,
        location_id: locationId,
        status,
        assigned_to: assignedTo,
        purchase_date: purchaseDate,
        warranty_expiry: warrantyExpiry,
        supplier,
        notes
      };

      let savedAsset: Asset;
      if (isEditing) {
        savedAsset = await api.updateAsset(editAsset.id, payload);
      } else {
        savedAsset = await api.createAsset(payload);
      }

      // If photo was captured/selected, upload it
      if (selectedPhotoFile) {
        await api.uploadPhoto(savedAsset.id, selectedPhotoFile, `Foto de ${savedAsset.name}`, true);
        // Refresh asset to include photo
        savedAsset = await api.getAsset(savedAsset.id);
      }

      onSuccess(savedAsset);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al guardar el artículo');
    } finally {
      setSaving(false);
    }
  };

  const statusOptions: AssetStatus[] = [
    'Nuevo',
    'Activo',
    'En almacén',
    'Asignado',
    'En reparación',
    'Dañado',
    'Perdido',
    'Retirado',
    'Desechado'
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-bh-navy/60 ios-backdrop animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-ios overflow-hidden border border-bh-line my-8 animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 bg-bh-soft border-b border-bh-line flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-bh-blue/10 flex items-center justify-center text-bh-blue font-bold">
              {isEditing ? '✎' : '+'}
            </div>
            <div>
              <h3 className="text-base font-bold text-bh-navy">
                {isEditing ? `Editar Artículo (${editAsset.internal_code})` : 'Registrar Nuevo Inventario'}
              </h3>
              <p className="text-[11px] text-bh-muted">
                {isEditing ? 'Actualiza los datos del equipo' : 'Flujo rápido de registro operativo para campo y PC'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white hover:bg-bh-line flex items-center justify-center text-bh-muted hover:text-bh-ink transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          
          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Photo Capture Section (Optimized for Mobile Camera & Desktop Upload) */}
          <div className="p-4 rounded-2xl bg-bh-soft border border-bh-line/80 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-bh-navy flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-bh-blue" />
                <span>Paso 7: Tomar o Subir Fotografía</span>
              </label>
              <span className="text-[10px] text-bh-muted font-medium">Recomendado para campo</span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              {/* Photo Preview Box */}
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-white border-2 border-dashed border-bh-line overflow-hidden shrink-0 flex items-center justify-center relative shadow-subtle">
                {photoPreview ? (
                  <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center p-2">
                    <Camera className="w-8 h-8 text-bh-muted/70 mx-auto mb-1" />
                    <span className="text-[10px] font-black uppercase tracking-wider text-bh-navy block">SIN IMAGEN</span>
                  </div>
                )}
              </div>

              {/* Photo Triggers */}
              <div className="flex-1 space-y-2 w-full text-center sm:text-left">
                <p className="text-xs text-bh-ink leading-relaxed">
                  Toma una foto con la cámara de tu teléfono o sube una imagen de la placa, serial o vista frontal del equipo.
                </p>
                <div className="flex flex-wrap gap-2 justify-center sm:justify-start items-center">
                  {/* Native Mobile Camera Capture */}
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-white bg-bh-blue hover:bg-[#0c6ea5] shadow-sm ios-press">
                    <Camera className="w-3.5 h-3.5" />
                    <span>Tomar Foto</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                  </label>

                  {/* Desktop File Picker */}
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-bh-ink bg-white hover:bg-bh-soft border border-bh-line transition-colors">
                    <Upload className="w-3.5 h-3.5 text-bh-muted" />
                    <span>Seleccionar Archivo</span>
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                  </label>

                  {/* AI & OCR Trigger Button */}
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedPhotoFile) {
                        handleAnalyzeLabel(selectedPhotoFile);
                      } else {
                        setShowManualTextInput(!showManualTextInput);
                      }
                    }}
                    disabled={analyzingOcr}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold text-bluehawk-deep bg-bluehawk-sky/30 hover:bg-bluehawk-sky/50 border border-bluehawk-blue/40 transition-all shadow-xs"
                    title="Leer marca, modelo y serie de la etiqueta con Vision"
                  >
                    {analyzingOcr ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-bluehawk-blue" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-bluehawk-blue" />
                    )}
                    <span>{analyzingOcr ? 'Leyendo...' : 'Analizar etiqueta con Vision'}</span>
                  </button>

                  {photoPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPhotoFile(null);
                        setPhotoPreview(null);
                        setAiSuggestion(null);
                      }}
                      className="px-2 py-1 text-xs text-rose-600 hover:underline"
                    >
                      Quitar foto
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* OCR / AI Loading Progress */}
            {analyzingOcr && (
              <div className="p-3 rounded-2xl bg-bluehawk-soft border border-bluehawk-sky/60 flex items-center space-x-2.5 animate-pulse">
                <Loader2 className="w-4 h-4 text-bluehawk-blue animate-spin shrink-0" />
                <span className="text-xs font-semibold text-bluehawk-deep">{ocrProgress}</span>
              </div>
            )}

            {/* Manual Label Text Fallback / Direct Entry */}
            {showManualTextInput && !analyzingOcr && (
              <div className="p-3.5 rounded-2xl bg-white border border-bluehawk-line space-y-2 mt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-bluehawk-navy flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-bluehawk-blue" />
                    <span>Texto de la Etiqueta o Placa del Equipo</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowManualTextInput(false)}
                    className="text-[11px] text-bluehawk-muted hover:text-bluehawk-navy"
                  >
                    Cerrar
                  </button>
                </div>
                <textarea
                  value={manualLabelText}
                  onChange={(e) => setManualLabelText(e.target.value)}
                  placeholder="Pega o escribe el texto de la etiqueta (ej: S/N: 245A4C9988, MAC: 00:1A:2B:3C:4D:5E, UDM-SE, Ubiquiti...)"
                  rows={2}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-bluehawk-line focus:outline-none focus:ring-1 focus:ring-bluehawk-blue"
                />
                <button
                  type="button"
                  onClick={() => handleAnalyzeLabel(manualLabelText)}
                  disabled={!manualLabelText.trim() || analyzingOcr}
                  className="px-4 py-1.5 rounded-full text-xs font-bold text-white bg-bluehawk-navy hover:bg-bluehawk-deep transition-colors disabled:opacity-50"
                >
                  Analizar con IA
                </button>
              </div>
            )}

            {/* AI Suggestion Card - Mandatory Human Confirmation */}
            {aiSuggestion && (
              <div className="p-4 rounded-2xl bg-gradient-to-br from-bluehawk-soft to-white border-2 border-bluehawk-blue/40 shadow-sm space-y-3 mt-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 rounded-full bg-bluehawk-blue/10 flex items-center justify-center text-bluehawk-blue">
                      <Sparkles className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-bold text-bluehawk-navy">
                      Sugerencias Detectadas por el Asistente IA
                    </span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-bluehawk-blue/10 text-bluehawk-blue border border-bluehawk-sky/40">
                    {Math.round(aiSuggestion.confidence * 100)}% estimado
                  </span>
                </div>

                {/* Duplicate warning if any */}
                {aiSuggestion.duplicate_warning && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                    <span className="font-semibold">{aiSuggestion.duplicate_warning}</span>
                  </div>
                )}

                {/* Detected Values Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2 rounded-xl bg-white border border-bluehawk-line/60">
                    <span className="text-[10px] text-bluehawk-muted uppercase font-bold block">Marca</span>
                    <span className="font-bold text-bluehawk-navy">{aiSuggestion.brand || 'No detectada'}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-white border border-bluehawk-line/60">
                    <span className="text-[10px] text-bluehawk-muted uppercase font-bold block">Modelo</span>
                    <span className="font-bold text-bluehawk-navy truncate block">{aiSuggestion.model || 'No detectado'}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-white border border-bluehawk-line/60">
                    <span className="text-[10px] text-bluehawk-muted uppercase font-bold block">Serial (S/N)</span>
                    <span className="font-mono font-bold text-bluehawk-deep truncate block">{aiSuggestion.serial_number || 'No detectado'}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-white border border-bluehawk-line/60">
                    <span className="text-[10px] text-bluehawk-muted uppercase font-bold block">Categoría</span>
                    <span className="font-bold text-bluehawk-navy truncate block">{aiSuggestion.suggested_category_name || 'No inferida'}</span>
                  </div>
                </div>

                {/* Confirmation Actions */}
                <div className="flex items-center justify-between pt-1 border-t border-bluehawk-line/60">
                  <span className="text-[10px] text-bluehawk-muted font-medium">
                    * Confirma antes de aplicar los datos al formulario
                  </span>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setAiSuggestion(null)}
                      className="px-3 py-1.5 rounded-full text-xs text-bluehawk-muted hover:text-bluehawk-navy transition-colors"
                    >
                      Descartar
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyAiSuggestion}
                      className={`inline-flex items-center space-x-1 px-4 py-1.5 rounded-full text-xs font-bold transition-all shadow-xs ${
                        appliedSuggestion
                          ? 'bg-emerald-600 text-white'
                          : 'bg-bluehawk-blue text-white hover:bg-bluehawk-deep'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{appliedSuggestion ? 'Sugerencias Aplicadas ✓' : 'Aplicar Sugerencias'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Step 1: Category Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-bh-navy">
              Paso 1: Categoría del Equipo <span className="text-rose-500">*</span>
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-bh-soft border border-bh-line text-xs sm:text-sm font-medium text-bh-ink focus:outline-none focus:ring-2 focus:ring-bh-blue"
              required
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.description ? `(${c.description})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Step 2: Name & Description */}
          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-bh-navy block mb-1">
                Paso 2: Nombre del Artículo <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Switch Cisco Catalyst 9300 48P, Laptop Lenovo ThinkPad..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-bh-soft border border-bh-line text-xs sm:text-sm text-bh-ink placeholder-bh-muted focus:outline-none focus:ring-2 focus:ring-bh-blue"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-bh-muted block mb-1">
                Descripción operativa / características
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="Detalles sobre puertos, capacidad, accesorios incluidos..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-bh-soft border border-bh-line text-xs text-bh-ink placeholder-bh-muted focus:outline-none focus:ring-2 focus:ring-bh-blue"
              />
            </div>
          </div>

          {/* Step 3 & 4: Brand, Model, Serial (with Duplicate Check) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-bh-navy block mb-1">
                Marca
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Cisco, Dell, HP..."
                className="w-full px-3 py-2 rounded-2xl bg-bh-soft border border-bh-line text-xs text-bh-ink focus:outline-none focus:ring-2 focus:ring-bh-blue"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-bh-navy block mb-1">
                Modelo
              </label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="C9300-48P, R750..."
                className="w-full px-3 py-2 rounded-2xl bg-bh-soft border border-bh-line text-xs text-bh-ink focus:outline-none focus:ring-2 focus:ring-bh-blue"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-bh-navy block mb-1 flex items-center justify-between">
                <span>Número de Serie</span>
                {checkingSerial && <Loader2 className="w-3 h-3 animate-spin text-bh-blue" />}
              </label>
              <input
                type="text"
                value={serialNumber}
                onChange={(e) => {
                  setSerialNumber(e.target.value);
                  if (serialWarning) setSerialWarning(null);
                }}
                onBlur={handleSerialBlur}
                placeholder="SN impreso en etiqueta"
                className={`w-full px-3 py-2 rounded-2xl bg-bh-soft border text-xs font-mono focus:outline-none focus:ring-2 ${
                  serialWarning
                    ? 'border-rose-400 bg-rose-50/50 focus:ring-rose-400'
                    : 'border-bh-line focus:ring-bh-blue'
                }`}
              />
            </div>
          </div>

          {/* Duplicate Serial Alert */}
          {serialWarning && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span className="font-semibold">{serialWarning}</span>
            </div>
          )}

          {/* MAC Address (Optional) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-bh-navy block mb-1">
                Dirección MAC (cuando aplique)
              </label>
              <input
                type="text"
                value={macAddress}
                onChange={(e) => setMacAddress(e.target.value)}
                placeholder="00:11:22:33:44:55"
                className="w-full px-3 py-2 rounded-2xl bg-bh-soft border border-bh-line text-xs font-mono focus:outline-none focus:ring-2 focus:ring-bh-blue"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-bh-navy block mb-1">
                Responsable / Asignado a
              </label>
              <input
                type="text"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                placeholder="Nombre del técnico o departamento"
                className="w-full px-3 py-2 rounded-2xl bg-bh-soft border border-bh-line text-xs focus:outline-none focus:ring-2 focus:ring-bh-blue"
              />
            </div>
          </div>

          {/* Step 5 & 6: Location & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-bh-navy block mb-1">
                Paso 5: Ubicación en Edificio <span className="text-rose-500">*</span>
              </label>
              <select
                value={locationId}
                onChange={(e) => setLocationId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-2xl bg-bh-soft border border-bh-line text-xs font-medium text-bh-ink focus:outline-none focus:ring-2 focus:ring-bh-blue"
                required
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.full_path}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-bh-navy block mb-1">
                Paso 6: Estado del Inventario <span className="text-rose-500">*</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AssetStatus)}
                className="w-full px-3 py-2 rounded-2xl bg-bh-soft border border-bh-line text-xs font-semibold text-bh-navy focus:outline-none focus:ring-2 focus:ring-bh-blue"
                required
              >
                {statusOptions.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Additional Operational Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="text-[11px] font-semibold text-bh-muted block mb-1">Fecha de Compra</label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full px-3 py-1.5 rounded-2xl bg-bh-soft border border-bh-line text-xs text-bh-ink"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-bh-muted block mb-1">Vencimiento Garantía</label>
              <input
                type="date"
                value={warrantyExpiry}
                onChange={(e) => setWarrantyExpiry(e.target.value)}
                className="w-full px-3 py-1.5 rounded-2xl bg-bh-soft border border-bh-line text-xs text-bh-ink"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-bh-muted block mb-1">Proveedor</label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Distribuidor / Marca"
                className="w-full px-3 py-1.5 rounded-2xl bg-bh-soft border border-bh-line text-xs text-bh-ink"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-[11px] font-semibold text-bh-muted block mb-1">Observaciones generales</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notas de instalación, IP, configuraciones específicas..."
              className="w-full px-3.5 py-2 rounded-2xl bg-bh-soft border border-bh-line text-xs text-bh-ink"
            />
          </div>

          {/* Step 8: Action Buttons */}
          <div className="pt-4 border-t border-bh-line flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full text-xs font-semibold text-bh-muted hover:text-bh-ink hover:bg-bh-soft transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || !!serialWarning}
              className="px-6 py-2.5 rounded-full text-xs font-bold text-white bg-bh-blue hover:bg-[#0c6ea5] shadow-sm shadow-bh-blue/20 disabled:opacity-50 inline-flex items-center gap-2 ios-press"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>{isEditing ? 'Guardar Cambios' : 'Paso 8: Guardar Artículo'}</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
