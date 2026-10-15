import React, { useEffect, useState, useRef } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { 
  X, 
  Camera, 
  AlertCircle, 
  Search, 
  RefreshCw, 
  CheckCircle2, 
  Sparkles, 
  Zap, 
  Check, 
  Edit3, 
  RotateCcw,
  MapPin,
  Tag
} from 'lucide-react';
import { Asset, Category, Location, LabelParseResponse } from '../../types';
import { api } from '../../services/api';
import { captureLabelFrame, prepareLabelImage } from '../../services/labelImage';

interface QrScannerModalProps {
  onClose: () => void;
  onAssetFound: (asset: Asset) => void;
  categories: Category[];
  locations: Location[];
  onAssetCreated?: (asset: Asset) => void;
  onEditNewFromAi?: (partialAsset: Partial<Asset>) => void;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({ 
  onClose, 
  onAssetFound,
  categories,
  locations,
  onAssetCreated,
  onEditNewFromAi
}) => {
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [searchingManual, setSearchingManual] = useState(false);
  const [lookupFeedback, setLookupFeedback] = useState<string | null>(null);

  // Auto-registration mode preference (persisted in localStorage)
  const [autoRegister, setAutoRegister] = useState<boolean>(() => {
    return localStorage.getItem('bh_auto_register') === 'true';
  });

  // AI Detection & Confirmation State
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [aiDetected, setAiDetected] = useState<LabelParseResponse | null>(null);
  const [scannedRawCode, setScannedRawCode] = useState<string>('');
  
  // Confirmation form fields
  const [confirmName, setConfirmName] = useState('');
  const [confirmCategoryId, setConfirmCategoryId] = useState<number>(categories[0]?.id || 1);
  const [confirmLocationId, setConfirmLocationId] = useState<number>(locations[0]?.id || 1);
  const [savingNewAsset, setSavingNewAsset] = useState(false);
  const [saveSuccessAsset, setSaveSuccessAsset] = useState<Asset | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const processingRef = useRef(false);
  const startingRef = useRef(false);
  const mountedRef = useRef(true);
  const labelFileRef = useRef<HTMLInputElement>(null);
  const scanContextRef = useRef({ autoRegister, locationId: confirmLocationId, categories, locations });
  scanContextRef.current = { autoRegister, locationId: confirmLocationId, categories, locations };
  const scannerContainerId = 'bluehawk-qr-reader-viewport';

  const toggleAutoRegister = () => {
    const next = !autoRegister;
    setAutoRegister(next);
    localStorage.setItem('bh_auto_register', next.toString());
  };

  const startScanner = async () => {
    if (startingRef.current || scannerRef.current?.isScanning) return;
    startingRef.current = true;
    try {
      const html5QrCode = scannerRef.current || new Html5Qrcode(scannerContainerId, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE, Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39, Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8, Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E, Html5QrcodeSupportedFormats.DATA_MATRIX,
          Html5QrcodeSupportedFormats.ITF],
        verbose: false,
      });
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1.0
        },
        async (decodedText) => {
          if (processingRef.current) return;
          // Capture the full label BEFORE stopping the camera.
          await handleCodeDetected(decodedText, captureLabelFrame(scannerContainerId));
        },
        () => {
          // Noise parse error - ignore standard video frames
        }
      );

      if (!mountedRef.current) {
        await html5QrCode.stop();
        return;
      }
      setScanning(true);
      setCameraError(null);
    } catch (err: any) {
      if (!mountedRef.current) return;
      console.warn('Camera scan start failed:', err);
      setScanning(false);
      setCameraError('No se pudo acceder a la cámara. Comprueba los permisos o ingresa el código manual abajo.');
    } finally {
      startingRef.current = false;
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    startScanner();

    return () => {
      mountedRef.current = false;
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(console.warn);
      }
    };
  }, []);

  const handleCodeDetected = async (rawText: string, imageDataUrl?: string) => {
    if (processingRef.current) return;
    processingRef.current = true;
    try {
      if (scannerRef.current?.isScanning) await scannerRef.current.stop();
      setScanning(false);
      setAiDetected(null);
      setCameraError(null);
      await identifyEquipment(rawText, imageDataUrl);
    } catch (error) {
      setCameraError(error instanceof Error ? error.message : 'No se pudo analizar el equipo.');
    } finally {
      processingRef.current = false;
    }
  };

  const identifyEquipment = async (rawText: string, imageDataUrl?: string) => {
    const { autoRegister, locationId, categories, locations } = scanContextRef.current;
    setScannedRawCode(rawText);
    setLookupFeedback('Buscando en inventario existente...');
    
    // Extract internal code pattern BH-YYYY-XXXX if present
    const codeMatch = rawText.match(/BH-\d{4}-\d{4}/i);
    const targetCode = codeMatch ? codeMatch[0].toUpperCase() : rawText.trim();

    // 1. Try finding existing asset
    let existingAsset: Asset | null = null;
    try {
      if (!targetCode) throw new Error('No hay código; analizar la foto.');
      existingAsset = await api.getAssetByCode(targetCode);
    } catch {
      try {
        const results = targetCode ? await api.getAssets({ query: targetCode }) : [];
        if (results && results.length > 0) {
          // If exact match on serial or internal code
          const exact = results.find(
            a => a.internal_code.toUpperCase() === targetCode.toUpperCase() ||
                 a.serial_number?.toUpperCase() === targetCode.toUpperCase() ||
                 a.mac_address?.replace(/[:.\-]/g, '').toUpperCase() === targetCode.replace(/[:.\-]/g, '').toUpperCase()
          );
          existingAsset = exact || null;
        }
      } catch {
        existingAsset = null;
      }
    }

    // Existing Asset Found -> Open Technical Sheet Immediately
    if (existingAsset) {
      setLookupFeedback(`¡Equipo encontrado! ${existingAsset.internal_code} - ${existingAsset.name}`);
      setTimeout(() => {
        if (!mountedRef.current) return;
        onAssetFound(existingAsset!);
        onClose();
      }, 400);
      return;
    }

    // 2. Asset does NOT exist -> Run AI Assistant Recognition
    setLookupFeedback('Equipo nuevo detectado. Analizando con Asistente IA...');
    setAnalyzingAi(true);

    try {
      const aiResponse = await api.parseLabel(rawText, imageDataUrl);
      if (!mountedRef.current) return;
      setAiDetected(aiResponse);

      const defaultCategory = aiResponse.suggested_category_id || (categories[0]?.id || 1);
      const defaultName = aiResponse.suggested_name || (aiResponse.model ? `${aiResponse.brand || ''} ${aiResponse.model}`.trim() : 'Equipo nuevo');
      
      setConfirmName(defaultName);
      setConfirmCategoryId(defaultCategory);

      // Check if Automatic Registration is active and criteria are met
      if (autoRegister && aiResponse.auto_register_eligible && !aiResponse.duplicate_warning &&
          categories.some(c => c.id === aiResponse.suggested_category_id) && locations.some(l => l.id === locationId)) {
        setLookupFeedback(`⚡ Auto-registro activo: Guardando ${defaultName}...`);
        
        const autoPayload: Partial<Asset> = {
          name: defaultName,
          category_id: defaultCategory,
          location_id: locationId,
          brand: aiResponse.brand,
          model: aiResponse.model,
          serial_number: aiResponse.serial_number,
          mac_address: aiResponse.mac_address,
          status: 'Activo'
        };

        const created = await api.createAsset(autoPayload);
        setSaveSuccessAsset(created);
        onAssetCreated?.(created);
        setLookupFeedback(`✓ Registrado exitosamente: ${created.internal_code}`);
        setTimeout(() => {
          if (!mountedRef.current) return;
          onAssetFound(created);
          onClose();
        }, 800);
        return;
      }

      // If NOT automatic: show confirmation dialog
      setLookupFeedback(null);
    } catch (err: any) {
      setCameraError(`No se pudo identificar automáticamente el equipo. Error: ${err.message || 'Desconocido'}`);
    } finally {
      setAnalyzingAi(false);
    }
  };

  const handleConfirmAndSave = async () => {
    if (!aiDetected) return;
    setSavingNewAsset(true);

    try {
      const payload: Partial<Asset> = {
        name: confirmName.trim() || aiDetected.suggested_name || 'Nuevo Equipo',
        category_id: confirmCategoryId,
        location_id: confirmLocationId,
        brand: aiDetected.brand,
        model: aiDetected.model,
        serial_number: aiDetected.serial_number,
        mac_address: aiDetected.mac_address,
        status: 'Activo'
      };

      const created = await api.createAsset(payload);
      setSaveSuccessAsset(created);
      onAssetCreated?.(created);
      setTimeout(() => {
        if (!mountedRef.current) return;
        onAssetFound(created);
        onClose();
      }, 500);
    } catch (err: any) {
      alert(`Error al registrar equipo: ${err.message}`);
    } finally {
      setSavingNewAsset(false);
    }
  };

  const handleEditFullForm = () => {
    if (!aiDetected) return;
    const partial: Partial<Asset> = {
      name: confirmName.trim() || aiDetected.suggested_name,
      category_id: confirmCategoryId,
      location_id: confirmLocationId,
      brand: aiDetected.brand,
      model: aiDetected.model,
      serial_number: aiDetected.serial_number,
      mac_address: aiDetected.mac_address,
      status: 'Activo'
    };
    onEditNewFromAi?.(partial);
    onClose();
  };

  const handleResetScan = () => {
    setAiDetected(null);
    setSaveSuccessAsset(null);
    setLookupFeedback(null);
    setCameraError(null);
    setScannedRawCode('');
    startScanner();
  };

  const handleLabelPhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || processingRef.current) return;
    processingRef.current = true;
    setAnalyzingAi(true);
    try {
      if (scannerRef.current?.isScanning) await scannerRef.current.stop();
      setScanning(false);
      setAiDetected(null);
      setCameraError(null);
      const image = await prepareLabelImage(file);
      await identifyEquipment(scannedRawCode, image);
    } catch (error) {
      setCameraError(error instanceof Error ? error.message : 'No se pudo leer la foto.');
    } finally {
      processingRef.current = false;
      setAnalyzingAi(false);
    }
  };

  const handleManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    setSearchingManual(true);
    setLookupFeedback(null);
    await handleCodeDetected(manualCode.trim());
    setSearchingManual(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-bluehawk-navy/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg border border-bluehawk-line/60 overflow-hidden my-6">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-bluehawk-line/60 bg-bluehawk-soft/60">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-full bg-bluehawk-blue/10 flex items-center justify-center text-bluehawk-blue">
              {aiDetected ? <Sparkles className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="font-bold text-bluehawk-navy text-sm sm:text-base">
                {aiDetected ? 'Asistente IA: Reconocimiento de Equipo' : 'Escáner Inteligente Blue Hawk'}
              </h3>
              <p className="text-[11px] text-bluehawk-muted font-medium">
                {aiDetected ? 'Confirma los datos antes de agregar al inventario' : 'Reconoce códigos QR, códigos de barras o etiquetas de equipos'}
              </p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-bluehawk-muted hover:text-bluehawk-navy hover:bg-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
          
          {/* Automatic Mode Toggle Banner */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-bluehawk-soft/70 border border-bluehawk-line/80">
            <div className="flex items-center space-x-2.5">
              <div className={`w-7 h-7 rounded-xl flex items-center justify-center transition-colors ${
                autoRegister ? 'bg-amber-500 text-white shadow-sm' : 'bg-white text-bluehawk-muted border border-bluehawk-line'
              }`}>
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-bluehawk-navy block">Modo Registro Automático</span>
                <span className="text-[10px] text-bluehawk-muted font-medium">
                  {autoRegister ? 'Activo: registra etiquetas con modelo y serie/MAC legibles' : 'Inactivo: requiere confirmación previa'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleAutoRegister}
              aria-label="Activar o desactivar registro automático"
              aria-pressed={autoRegister}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                autoRegister ? 'bg-amber-500' : 'bg-gray-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  autoRegister ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {autoRegister && (
            <label className="block text-xs font-semibold text-bluehawk-navy">
              Ubicación para el registro automático
              <select value={confirmLocationId} onChange={e => setConfirmLocationId(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-bluehawk-line px-3 py-2">
                {locations.map(l => <option key={l.id} value={l.id}>{l.full_path}</option>)}
              </select>
            </label>
          )}
          <input ref={labelFileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleLabelPhoto} />
          <button type="button" disabled={analyzingAi || savingNewAsset}
            onClick={() => labelFileRef.current?.click()}
            className="w-full rounded-xl border border-bluehawk-blue/30 px-3 py-2 text-xs font-semibold text-bluehawk-blue disabled:opacity-50">
            Fotografiar o subir la etiqueta completa
          </button>
          <p className="text-xs text-bluehawk-muted">Enfoca el modelo y la serie junto al código. Si el código solo contiene un identificador, toma una foto clara de la etiqueta.</p>

          {/* Keep the viewport mounted so the same scanner can restart. */}
          <div className={aiDetected ? 'hidden' : ''}>
            <div className="flex flex-col items-center">
              <div className="relative w-full max-w-[300px] aspect-square bg-slate-900 rounded-3xl overflow-hidden border-2 border-bluehawk-blue/40 shadow-inner flex items-center justify-center">
                
                {/* Video container */}
                <div id={scannerContainerId} className="w-full h-full object-cover" />

                {/* Visual targeting overlay */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-48 h-48 border-2 border-bluehawk-sky/80 rounded-2xl relative animate-pulse">
                    <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-white rounded-tl" />
                    <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-white rounded-tr" />
                    <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-white rounded-bl" />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-white rounded-br" />
                  </div>
                </div>

                {/* Analyzing or Error State */}
                {(analyzingAi || cameraError) && (
                  <div className="absolute inset-0 bg-slate-900/90 flex flex-col items-center justify-center p-4 text-center z-10">
                    {analyzingAi ? (
                      <>
                        <RefreshCw className="w-8 h-8 text-bluehawk-sky animate-spin mb-2" />
                        <p className="text-xs text-white font-semibold">Analizando equipo con IA...</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-8 h-8 text-amber-400 mb-2" />
                        <p className="text-xs text-white/90 leading-relaxed font-medium">{cameraError}</p>
                      </>
                    )}
                  </div>
                )}
              </div>

              <button type="button" disabled={!scanning || analyzingAi} onClick={() => {
                const frame = captureLabelFrame(scannerContainerId);
                if (frame) void handleCodeDetected('', frame);
              }} className="mt-3 rounded-xl bg-bluehawk-blue px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">
                Analizar etiqueta con Vision
              </button>
              {!scanning && cameraError && <button type="button" onClick={handleResetScan}
                className="mt-2 text-xs font-semibold text-bluehawk-blue">Reintentar cámara</button>}

              {/* Feedback badge */}
              {lookupFeedback && (
                <div className="mt-3 flex items-center space-x-2 text-xs font-semibold text-bluehawk-deep bg-bluehawk-soft px-3.5 py-1.5 rounded-full border border-bluehawk-sky/50 animate-fade-in">
                  <CheckCircle2 className="w-3.5 h-3.5 text-bluehawk-blue flex-shrink-0" />
                  <span className="truncate">{lookupFeedback}</span>
                </div>
              )}

              {/* Manual Input Fallback */}
              <div className="w-full mt-5 pt-4 border-t border-bluehawk-line/60">
                <p className="text-xs font-medium text-bluehawk-muted text-center mb-2">
                  ¿Sin cámara o código dañado? Escribe el código o serial:
                </p>
                <form onSubmit={handleManualSearch} className="flex items-center space-x-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder="Ej: BH-2026-0001, FCW2340L0AB, UDM-SE..."
                      value={manualCode}
                      onChange={(e) => setManualCode(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 text-xs rounded-full border border-bluehawk-line focus:outline-none focus:ring-2 focus:ring-bluehawk-blue/20 focus:border-bluehawk-blue"
                    />
                    <Search className="w-3.5 h-3.5 text-bluehawk-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                  </div>
                  <button
                    type="submit"
                    disabled={searchingManual || !manualCode.trim()}
                    className="px-4 py-2 rounded-full text-xs font-bold text-white bg-bluehawk-navy hover:bg-bluehawk-deep disabled:opacity-50 transition-colors flex items-center space-x-1"
                  >
                    {searchingManual ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <span>Identificar</span>}
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* VIEW B: AI Recognition & Confirmation Card (When equipment is recognized) */}
          {aiDetected && cameraError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            {cameraError}
          </div>}
          {aiDetected && (
            <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
              
              {/* Question Banner */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-bluehawk-blue/10 to-bluehawk-deep/10 border border-bluehawk-blue/30 space-y-1">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-bluehawk-blue shrink-0" />
                  <span className="text-xs font-bold text-bluehawk-navy">
                    {aiDetected.recognition_source === 'openai_vision' ? 'Datos leídos con Vision' : 'Datos sugeridos: revisar etiqueta'}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-bluehawk-blue text-white ml-auto">
                    {Math.round(aiDetected.confidence * 100)}% estimado
                  </span>
                </div>
                <p className="text-xs text-bluehawk-ink leading-relaxed">
                  ¿La información es correcta para agregar el nuevo registro al inventario?
                </p>
              </div>

              {aiDetected.recognition_warning && <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                {aiDetected.recognition_warning}
              </div>}

              {/* Conflict / Duplicate Alert if any */}
              {aiDetected.duplicate_warning && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                  <span className="font-semibold">{aiDetected.duplicate_warning}</span>
                </div>
              )}

              {/* Editable Fields for Quick Review */}
              <div className="space-y-3 p-4 rounded-2xl bg-bluehawk-soft/60 border border-bluehawk-line">
                
                {/* Name */}
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-bluehawk-muted block mb-1">
                    Nombre del Equipo
                  </label>
                  <input
                    type="text"
                    value={confirmName}
                    onChange={(e) => setConfirmName(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold text-bluehawk-navy rounded-xl bg-white border border-bluehawk-line focus:outline-none focus:ring-2 focus:ring-bluehawk-blue"
                  />
                </div>

                {/* Specs Grid */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-white border border-bluehawk-line/70">
                    <span className="text-[10px] text-bluehawk-muted uppercase font-bold block">Marca</span>
                    <span className="font-bold text-bluehawk-navy">{aiDetected.brand || 'No detectada'}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-bluehawk-line/70">
                    <span className="text-[10px] text-bluehawk-muted uppercase font-bold block">Modelo</span>
                    <span className="font-bold text-bluehawk-navy truncate block">{aiDetected.model || 'No detectado'}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-bluehawk-line/70">
                    <span className="text-[10px] text-bluehawk-muted uppercase font-bold block">Serial (S/N)</span>
                    <span className="font-mono font-bold text-bluehawk-deep truncate block">
                      {aiDetected.serial_number || 'No identificado'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-bluehawk-line/70">
                    <span className="text-[10px] text-bluehawk-muted uppercase font-bold block">Dirección MAC</span>
                    <span className="font-mono font-semibold text-bluehawk-ink truncate block">
                      {aiDetected.mac_address || 'N/A'}
                    </span>
                  </div>
                </div>

                {/* Category Selector */}
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-bluehawk-muted block mb-1 flex items-center gap-1">
                    <Tag className="w-3 h-3 text-bluehawk-blue" />
                    <span>Categoría Sugerida</span>
                  </label>
                  <select
                    value={confirmCategoryId}
                    onChange={(e) => setConfirmCategoryId(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-medium text-bluehawk-ink rounded-xl bg-white border border-bluehawk-line focus:outline-none focus:ring-2 focus:ring-bluehawk-blue"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Location Selector */}
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-bluehawk-muted block mb-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-bluehawk-blue" />
                    <span>Ubicación Destino en Edificio</span>
                  </label>
                  <select
                    value={confirmLocationId}
                    onChange={(e) => setConfirmLocationId(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-medium text-bluehawk-ink rounded-xl bg-white border border-bluehawk-line focus:outline-none focus:ring-2 focus:ring-bluehawk-blue"
                  >
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.full_path}
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-bluehawk-line/60">
                <button
                  type="button"
                  onClick={handleResetScan}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full text-xs font-medium text-bluehawk-muted hover:text-bluehawk-navy hover:bg-bluehawk-soft transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Escanear Otro</span>
                </button>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={handleEditFullForm}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-full text-xs font-semibold text-bluehawk-ink bg-white border border-bluehawk-line hover:bg-bluehawk-soft transition-colors shadow-xs"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-bluehawk-blue" />
                    <span>Editar Todo</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleConfirmAndSave}
                    disabled={savingNewAsset || !confirmName.trim() || !!aiDetected.duplicate_warning ||
                      !categories.some(c => c.id === confirmCategoryId) || !locations.some(l => l.id === confirmLocationId)}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-bold text-white bg-bluehawk-blue hover:bg-bluehawk-deep shadow-md hover:shadow-lg transition-all disabled:opacity-50"
                  >
                    {savingNewAsset ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>{savingNewAsset ? 'Guardando...' : 'Confirmar y Guardar'}</span>
                  </button>
                </div>
              </div>

            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-bluehawk-soft/30 border-t border-bluehawk-line/60 flex items-center justify-between">
          <span className="text-[11px] text-bluehawk-muted">
            {autoRegister ? '⚡ Auto-registro activo para tomas masivas' : '💡 Validación y confirmación humana asistida'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-full text-xs font-semibold text-bluehawk-muted hover:text-bluehawk-navy hover:bg-white transition-colors"
          >
            Cerrar
          </button>
        </div>

      </div>
    </div>
  );
};
