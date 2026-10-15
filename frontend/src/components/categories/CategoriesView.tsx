import React, { useState } from 'react';
import { Category } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  Tag, 
  Boxes, 
  Plus, 
  X, 
  Laptop, 
  Monitor, 
  Server, 
  Network, 
  Wifi, 
  Shield, 
  Camera, 
  HardDrive, 
  BatteryCharging, 
  Printer, 
  Phone, 
  Wrench, 
  Cpu, 
  Layout,
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react';

interface CategoriesViewProps {
  categories: Category[];
  onSelectCategory: (categoryId: number) => void;
  onCategoryCreated?: () => void;
}

const AVAILABLE_ICONS = [
  { id: 'box', label: 'Caja / General', icon: Boxes },
  { id: 'laptop', label: 'Laptop', icon: Laptop },
  { id: 'desktop', label: 'PC / Pantalla', icon: Monitor },
  { id: 'server', label: 'Servidor', icon: Server },
  { id: 'network', label: 'Switch / Red', icon: Network },
  { id: 'wifi', label: 'Access Point', icon: Wifi },
  { id: 'shield', label: 'Firewall', icon: Shield },
  { id: 'camera', label: 'Cámara IP', icon: Camera },
  { id: 'hard-drive', label: 'NVR / Disco', icon: HardDrive },
  { id: 'battery-charging', label: 'UPS', icon: BatteryCharging },
  { id: 'printer', label: 'Impresora', icon: Printer },
  { id: 'phone', label: 'Teléfono', icon: Phone },
  { id: 'wrench', label: 'Herramientas', icon: Wrench },
  { id: 'cpu', label: 'Repuestos', icon: Cpu },
  { id: 'layout', label: 'Mobiliario', icon: Layout },
];

export const getCategoryIcon = (iconName?: string) => {
  switch (iconName?.toLowerCase()) {
    case 'laptop': return <Laptop className="w-5 h-5 text-bh-blue" />;
    case 'desktop':
    case 'monitor': return <Monitor className="w-5 h-5 text-bh-blue" />;
    case 'server': return <Server className="w-5 h-5 text-bh-blue" />;
    case 'network': return <Network className="w-5 h-5 text-bh-blue" />;
    case 'wifi': return <Wifi className="w-5 h-5 text-bh-blue" />;
    case 'shield': return <Shield className="w-5 h-5 text-bh-blue" />;
    case 'camera': return <Camera className="w-5 h-5 text-bh-blue" />;
    case 'hard-drive': return <HardDrive className="w-5 h-5 text-bh-blue" />;
    case 'battery-charging': return <BatteryCharging className="w-5 h-5 text-bh-blue" />;
    case 'printer': return <Printer className="w-5 h-5 text-bh-blue" />;
    case 'phone': return <Phone className="w-5 h-5 text-bh-blue" />;
    case 'wrench': return <Wrench className="w-5 h-5 text-bh-blue" />;
    case 'cpu': return <Cpu className="w-5 h-5 text-bh-blue" />;
    case 'layout': return <Layout className="w-5 h-5 text-bh-blue" />;
    default: return <Boxes className="w-5 h-5 text-bh-blue" />;
  }
};

export const CategoriesView: React.FC<CategoriesViewProps> = ({ 
  categories, 
  onSelectCategory,
  onCategoryCreated
}) => {
  const { canEdit } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('box');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleOpenModal = () => {
    setName('');
    setIcon('box');
    setDescription('');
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
    if (!name.trim()) {
      setError('Por favor indique el nombre de la categoría.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await api.createCategory({
        name: name.trim(),
        icon,
        description: description.trim() || undefined
      });

      setSuccess(true);
      setTimeout(() => {
        setIsModalOpen(false);
        onCategoryCreated?.();
      }, 600);
    } catch (err: any) {
      setError(err.message || 'Error al registrar la categoría');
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
            <Tag className="w-5 h-5 text-bh-blue" />
            <h2 className="text-base font-bold text-bh-navy uppercase tracking-wider">
              Categorías del Inventario
            </h2>
          </div>
          <p className="text-xs text-bh-muted">
            Clasificación oficial de activos de telecomunicaciones, servidores, cámaras y mobiliario del edificio.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={handleOpenModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-bh-blue text-white text-xs font-bold hover:bg-bh-navy transition-all shadow-md active:scale-95 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Categoría</span>
          </button>
        )}
      </div>

      {/* Grid of Categories or Empty State */}
      {categories.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-bh-line shadow-subtle flex flex-col items-center justify-center">
          <Tag className="w-12 h-12 text-bh-muted/40 mb-3" />
          <h3 className="text-sm font-bold text-bh-navy mb-1">No hay categorías registradas</h3>
          <p className="text-xs text-bh-muted max-w-sm mb-4">
            Cree clasificaciones estándar (Servidores, Switches, Firewalls, Laptops, etc.) para organizar el inventario.
          </p>
          {canEdit && (
            <button
              type="button"
              onClick={handleOpenModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-bh-blue text-white text-xs font-bold hover:bg-bh-navy transition-all shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Crear Primera Categoría</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className="bg-white rounded-2xl p-4 border border-bh-line shadow-subtle hover:border-bh-blue/50 hover:shadow-ios cursor-pointer transition-all ios-press"
            >
              <div className="w-9 h-9 rounded-xl bg-bh-soft flex items-center justify-center font-bold text-sm mb-2 border border-bh-line">
                {getCategoryIcon(cat.icon)}
              </div>
              <h4 className="text-sm font-bold text-bh-navy truncate">
                {cat.name}
              </h4>
              <p className="text-[11px] text-bh-muted mt-0.5 line-clamp-2 min-h-[30px]">
                {cat.description || 'Activos operativos del edificio'}
              </p>
              <div className="mt-2 text-[10px] font-semibold text-bh-blue">
                Ver artículos →
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Category Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-bluehawk-navy/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-bluehawk-line/60 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-bluehawk-line/60 bg-bluehawk-soft/50 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-bluehawk-blue/10 text-bluehawk-blue flex items-center justify-center">
                  <Tag className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-bluehawk-navy">Nueva Categoría de Activo</h3>
                  <p className="text-[11px] text-bluehawk-muted">Organización y clasificación en Blue Hawk</p>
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
                  <span>Categoría creada exitosamente.</span>
                </div>
              )}

              {/* Name */}
              <div>
                <label className="block text-xs font-bold text-bluehawk-navy mb-1">
                  Nombre de la Categoría <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Tablets, Cableado Estructurado, etc."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs border border-bluehawk-line focus:outline-none focus:ring-2 focus:ring-bluehawk-blue/20 focus:border-bluehawk-blue font-medium"
                />
              </div>

              {/* Icon Selector */}
              <div>
                <label className="block text-xs font-bold text-bluehawk-navy mb-1.5">
                  Icono Representativo
                </label>
                <div className="grid grid-cols-5 gap-2 max-h-36 overflow-y-auto p-1.5 border border-bluehawk-line/60 rounded-xl bg-slate-50/50">
                  {AVAILABLE_ICONS.map((item) => {
                    const IconComp = item.icon;
                    const isSelected = icon === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setIcon(item.id)}
                        className={`flex flex-col items-center justify-center p-2 rounded-xl border text-[10px] transition-all ${
                          isSelected
                            ? 'bg-bluehawk-blue text-white border-bluehawk-blue shadow-xs font-bold'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-bluehawk-blue/40'
                        }`}
                        title={item.label}
                      >
                        <IconComp className={`w-4 h-4 mb-0.5 ${isSelected ? 'text-white' : 'text-bluehawk-blue'}`} />
                        <span className="truncate w-full text-center">{item.label.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-bluehawk-navy mb-1">
                  Descripción (Opcional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Detalle los tipos de equipos que comprende esta categoría..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs border border-bluehawk-line focus:outline-none focus:ring-2 focus:ring-bluehawk-blue/20 focus:border-bluehawk-blue font-medium resize-none"
                />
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
                    <span>Crear Categoría</span>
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

