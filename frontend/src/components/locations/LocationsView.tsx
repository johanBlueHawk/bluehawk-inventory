import React, { useState, useMemo } from 'react';
import { Location } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  MapPin, 
  Building2, 
  Plus, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  ChevronRight,
  Layers
} from 'lucide-react';

interface LocationsViewProps {
  locations: Location[];
  onSelectLocation: (locationId: number) => void;
  onLocationCreated?: () => void;
}

const COMMON_FLOORS = [
  'Piso 1',
  'Piso 2',
  'Piso 3',
  'Sótano',
  'Azotea / Techo',
  'Exterior'
];

export const LocationsView: React.FC<LocationsViewProps> = ({ 
  locations, 
  onSelectLocation,
  onLocationCreated
}) => {
  const { canEdit } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [building, setBuilding] = useState('Blue Hawk');
  const [floor, setFloor] = useState('Piso 1');
  const [customFloor, setCustomFloor] = useState('');
  const [isCustomFloor, setIsCustomFloor] = useState(false);
  const [roomOrOffice, setRoomOrOffice] = useState('');
  const [rackOrShelf, setRackOrShelf] = useState('');
  const [boxOrArea, setBoxOrArea] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Computed preview path
  const previewPath = useMemo(() => {
    const selectedFloor = isCustomFloor ? customFloor.trim() : floor;
    const parts = [building.trim()];
    if (selectedFloor) parts.push(selectedFloor);
    if (roomOrOffice.trim()) parts.push(roomOrOffice.trim());
    if (rackOrShelf.trim()) parts.push(rackOrShelf.trim());
    if (boxOrArea.trim()) parts.push(boxOrArea.trim());
    return parts.join(' > ');
  }, [building, floor, customFloor, isCustomFloor, roomOrOffice, rackOrShelf, boxOrArea]);

  const handleOpenModal = () => {
    setBuilding('Blue Hawk');
    setFloor('Piso 1');
    setCustomFloor('');
    setIsCustomFloor(false);
    setRoomOrOffice('');
    setRackOrShelf('');
    setBoxOrArea('');
    setError(null);
    setSuccess(false);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    if (loading) return;
    setIsModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeFloor = isCustomFloor ? customFloor.trim() : floor.trim();

    if (!activeFloor) {
      setError('Por favor especifique el piso o nivel.');
      return;
    }

    if (!roomOrOffice.trim()) {
      setError('Por favor indique la sala, oficina o área técnica.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await api.createLocation({
        building: building.trim() || 'Blue Hawk',
        floor: activeFloor,
        room_or_office: roomOrOffice.trim(),
        rack_or_shelf: rackOrShelf.trim() || undefined,
        box_or_area: boxOrArea.trim() || undefined
      });

      setSuccess(true);
      setTimeout(() => {
        setIsModalOpen(false);
        onLocationCreated?.();
      }, 600);
    } catch (err: any) {
      setError(err.message || 'Error al registrar la ubicación');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 pb-20 md:pb-8">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 border border-bh-line shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="w-5 h-5 text-bh-blue" />
            <h2 className="text-base font-bold text-bh-navy uppercase tracking-wider">
              Estructura Jerárquica del Edificio Blue Hawk
            </h2>
          </div>
          <p className="text-xs text-bh-muted">
            Pisos, salas técnicas, oficinas, racks y estantes organizados para localización inmediata de equipos en campo y escritorio.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={handleOpenModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-bh-blue text-white text-xs font-bold hover:bg-bh-navy transition-all shadow-md active:scale-95 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Ubicación</span>
          </button>
        )}
      </div>

      {/* Grid of Locations or Empty State */}
      {locations.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-bh-line shadow-subtle flex flex-col items-center justify-center">
          <Building2 className="w-12 h-12 text-bh-muted/40 mb-3" />
          <h3 className="text-sm font-bold text-bh-navy mb-1">No hay ubicaciones registradas</h3>
          <p className="text-xs text-bh-muted max-w-sm mb-4">
            Comience creando las áreas físicas de Blue Hawk (pisos, racks, salas técnicas) para asignar y localizar activos.
          </p>
          {canEdit && (
            <button
              type="button"
              onClick={handleOpenModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-bh-blue text-white text-xs font-bold hover:bg-bh-navy transition-all shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Crear Primera Ubicación</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {locations.map((loc) => (
            <div
              key={loc.id}
              onClick={() => onSelectLocation(loc.id)}
              className="bg-white rounded-2xl p-4 border border-bh-line shadow-subtle hover:border-bh-blue/50 hover:shadow-ios cursor-pointer transition-all ios-press"
            >
              <div className="flex items-start justify-between">
                <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-bh-soft text-bh-navy border border-bh-line">
                  {loc.floor}
                </span>
                <span className="text-[10px] text-bh-blue font-semibold">Ver equipos →</span>
              </div>

              <h4 className="text-sm font-bold text-bh-navy mt-2">
                {loc.room_or_office}
              </h4>

              {(loc.rack_or_shelf || loc.box_or_area) && (
                <div className="flex items-center gap-2 mt-1 text-xs text-bh-muted font-medium">
                  {loc.rack_or_shelf && <span>{loc.rack_or_shelf}</span>}
                  {loc.rack_or_shelf && loc.box_or_area && <span>·</span>}
                  {loc.box_or_area && <span>{loc.box_or_area}</span>}
                </div>
              )}

              <div className="mt-3 pt-2 border-t border-bh-line/60 flex items-center gap-1.5 text-[10px] text-bh-muted truncate">
                <MapPin className="w-3 h-3 text-bh-sky shrink-0" />
                <span className="truncate">{loc.full_path}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Location Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-bluehawk-navy/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-bluehawk-line/60 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-bluehawk-line/60 bg-bluehawk-soft/50 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-bluehawk-blue/10 text-bluehawk-blue flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-bluehawk-navy">Nueva Ubicación Física</h3>
                  <p className="text-[11px] text-bluehawk-muted">Defina la posición en el edificio Blue Hawk</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={loading}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-rose-700 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-700 text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Ubicación registrada exitosamente.</span>
                </div>
              )}

              {/* Building & Floor Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-bluehawk-navy mb-1">
                    Edificio / Sede
                  </label>
                  <input
                    type="text"
                    value={building}
                    onChange={(e) => setBuilding(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl text-xs border border-bluehawk-line focus:outline-none focus:ring-2 focus:ring-bluehawk-blue/20 focus:border-bluehawk-blue font-medium"
                    placeholder="Blue Hawk"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-bluehawk-navy mb-1">
                    Piso / Nivel <span className="text-rose-500">*</span>
                  </label>
                  {!isCustomFloor ? (
                    <div className="flex gap-1.5">
                      <select
                        value={floor}
                        onChange={(e) => {
                          if (e.target.value === '__other__') {
                            setIsCustomFloor(true);
                            setCustomFloor('');
                          } else {
                            setFloor(e.target.value);
                          }
                        }}
                        className="w-full px-3.5 py-2 rounded-xl text-xs border border-bluehawk-line bg-white focus:outline-none focus:ring-2 focus:ring-bluehawk-blue/20 focus:border-bluehawk-blue font-medium"
                      >
                        {COMMON_FLOORS.map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                        <option value="__other__">+ Otro nivel...</option>
                      </select>
                    </div>
                  ) : (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        placeholder="Ej: Mezzanine, Piso 4"
                        value={customFloor}
                        onChange={(e) => setCustomFloor(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl text-xs border border-bluehawk-line focus:outline-none focus:ring-2 focus:ring-bluehawk-blue/20 focus:border-bluehawk-blue font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => setIsCustomFloor(false)}
                        className="px-2.5 py-1 text-[11px] font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-xl"
                      >
                        Lista
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Room / Office */}
              <div>
                <label className="block text-xs font-bold text-bluehawk-navy mb-1">
                  Sala, Oficina o Área Técnica <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Sala de Servidores, Almacén Central, Oficina de TI..."
                  value={roomOrOffice}
                  onChange={(e) => setRoomOrOffice(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs border border-bluehawk-line focus:outline-none focus:ring-2 focus:ring-bluehawk-blue/20 focus:border-bluehawk-blue font-medium"
                />
              </div>

              {/* Sub-locations: Rack / Shelf & Box / Area */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-bluehawk-navy mb-1">
                    Rack o Estante <span className="text-slate-400 font-normal">(Opcional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Rack 01, Estante B..."
                    value={rackOrShelf}
                    onChange={(e) => setRackOrShelf(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl text-xs border border-bluehawk-line focus:outline-none focus:ring-2 focus:ring-bluehawk-blue/20 focus:border-bluehawk-blue font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-bluehawk-navy mb-1">
                    Caja, Posición o Área <span className="text-slate-400 font-normal">(Opcional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: U12, Caja 03, Mesa 2..."
                    value={boxOrArea}
                    onChange={(e) => setBoxOrArea(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl text-xs border border-bluehawk-line focus:outline-none focus:ring-2 focus:ring-bluehawk-blue/20 focus:border-bluehawk-blue font-medium"
                  />
                </div>
              </div>

              {/* Hierarchy Live Preview */}
              <div className="p-3 rounded-2xl bg-bluehawk-soft/60 border border-bluehawk-sky/30">
                <span className="text-[10px] font-bold uppercase tracking-wider text-bluehawk-navy flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-bluehawk-blue" />
                  Ruta Jerárquica Generada:
                </span>
                <p className="text-xs font-mono font-semibold text-bluehawk-navy break-all">
                  {previewPath || 'Complete los campos para previsualizar...'}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={loading}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading || success}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold text-white bg-bluehawk-navy hover:bg-bluehawk-deep transition-all shadow-md active:scale-95 disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <span>Registrar Ubicación</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

