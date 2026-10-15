import React, { useState } from 'react';
import { Asset, Category, Location, AssetStatus } from '../../types';
import { 
  Search, 
  Filter, 
  ArrowUpDown, 
  MapPin, 
  Barcode, 
  ChevronRight, 
  X, 
  Camera, 
  Plus, 
  Layers,
  Sparkles,
  Copy,
  Check
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface InventoryViewProps {
  assets: Asset[];
  categories: Category[];
  locations: Location[];
  loading: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: number | null;
  setSelectedCategory: (c: number | null) => void;
  selectedStatus: string;
  setSelectedStatus: (s: string) => void;
  selectedLocation: number | null;
  setSelectedLocation: (l: number | null) => void;
  sortBy: string;
  setSortBy: (s: string) => void;
  onOpenAssetDetail: (id: number) => void;
  onOpenNewAsset: () => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  assets,
  categories,
  locations,
  loading,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  selectedStatus,
  setSelectedStatus,
  selectedLocation,
  setSelectedLocation,
  sortBy,
  setSortBy,
  onOpenAssetDetail,
  onOpenNewAsset
}) => {
  const { canEdit } = useAuth();
  const [copiedSerial, setCopiedSerial] = useState<string | null>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const copyToClipboard = (e: React.MouseEvent, text: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedSerial(text);
    setTimeout(() => setCopiedSerial(null), 2000);
  };

  const statusList = ['Todos', 'Activo', 'En almacén', 'Asignado', 'En reparación', 'Dañado', 'Nuevo', 'Retirado'];

  const getStatusBadge = (status: AssetStatus) => {
    switch (status) {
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
      case 'Retirado':
      case 'Desechado':
        return 'bg-gray-100 text-gray-700 border-gray-300';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="space-y-4 pb-24 md:pb-8">
      
      {/* Search Bar & Action Controls Bar */}
      <div className="bg-white rounded-3xl p-4 border border-bh-line shadow-subtle flex flex-col md:flex-row gap-3 items-center justify-between">
        
        {/* Live Search Input */}
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-bh-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nombre, código, serial, marca o modelo..."
            className="w-full pl-10 pr-10 py-2.5 rounded-full bg-bh-soft border border-bh-line text-xs sm:text-sm text-bh-ink placeholder-bh-muted focus:outline-none focus:ring-2 focus:ring-bh-blue focus:border-transparent transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-bh-muted hover:text-bh-ink"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filters and Sorters */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-between md:justify-end">
          
          {/* Location Selector (Desktop) */}
          <div className="hidden lg:flex items-center">
            <select
              value={selectedLocation || ''}
              onChange={(e) => setSelectedLocation(e.target.value ? Number(e.target.value) : null)}
              className="px-3 py-2 rounded-full bg-bh-soft border border-bh-line text-xs font-medium text-bh-ink focus:outline-none focus:ring-2 focus:ring-bh-blue"
            >
              <option value="">Todas las ubicaciones</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.floor} - {loc.room_or_office} {loc.rack_or_shelf ? `(${loc.rack_or_shelf})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-bh-muted" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 rounded-full bg-bh-soft border border-bh-line text-xs font-medium text-bh-ink focus:outline-none focus:ring-2 focus:ring-bh-blue"
            >
              <option value="date_desc">Más recientes primero</option>
              <option value="date_asc">Más antiguos primero</option>
              <option value="name_asc">Nombre (A - Z)</option>
              <option value="name_desc">Nombre (Z - A)</option>
              <option value="location">Ubicación física</option>
            </select>
          </div>

          {/* Mobile Filter Button */}
          <button
            onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
            className="md:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-bh-soft border border-bh-line text-xs font-semibold text-bh-navy"
          >
            <Filter className="w-3.5 h-3.5 text-bh-blue" />
            <span>Filtros</span>
          </button>

          {/* New Asset Button */}
          {canEdit && (
            <button
              onClick={onOpenNewAsset}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-bh-blue text-white shadow-sm shadow-bh-blue/20 hover:bg-[#0c6ea5] ios-press"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo</span>
            </button>
          )}

        </div>
      </div>

      {/* Categories Horizontal Pill Scroller */}
      <div className="relative overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
        <div className="flex items-center gap-2 min-w-max">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-180 ${
              selectedCategory === null
                ? 'bg-gradient-to-r from-bh-navy to-bh-deep text-white shadow-sm'
                : 'bg-white text-bh-ink hover:bg-bh-soft border border-bh-line'
            }`}
          >
            Todas las Categorías
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id === selectedCategory ? null : cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-180 flex items-center gap-1.5 ${
                selectedCategory === cat.id
                  ? 'bg-gradient-to-r from-bh-navy to-bh-deep text-white shadow-sm'
                  : 'bg-white text-bh-ink hover:bg-bh-soft border border-bh-line'
              }`}
            >
              <span>{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="relative overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
        <div className="flex items-center gap-1.5 min-w-max">
          <span className="text-[11px] font-bold text-bh-muted uppercase tracking-wider mr-1">Estado:</span>
          {statusList.map((st) => (
            <button
              key={st}
              onClick={() => setSelectedStatus(st)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                selectedStatus === st
                  ? 'bg-bh-blue text-white font-semibold shadow-xs'
                  : 'bg-white/80 text-bh-muted hover:text-bh-ink hover:bg-white border border-bh-line/70'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Active filters indicators */}
      {(searchQuery || selectedCategory !== null || selectedStatus !== 'Todos' || selectedLocation !== null) && (
        <div className="flex items-center gap-2 text-xs text-bh-muted pt-1">
          <span>Filtros activos:</span>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory(null);
              setSelectedStatus('Todos');
              setSelectedLocation(null);
            }}
            className="text-bh-blue font-semibold hover:underline"
          >
            Limpiar todos
          </button>
          <span className="text-bh-ink font-bold tabular-nums">({assets.length} resultados)</span>
        </div>
      )}

      {/* Content: Desktop Table & Mobile Cards */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-bh-line shadow-subtle">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-bh-blue mx-auto"></div>
          <p className="mt-4 text-xs font-semibold text-bh-muted">Cargando inventario...</p>
        </div>
      ) : assets.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-bh-line shadow-subtle">
          <Layers className="w-12 h-12 text-bh-sky mx-auto mb-3" />
          <h3 className="text-base font-bold text-bh-navy">No se encontraron artículos</h3>
          <p className="text-xs text-bh-muted mt-1 max-w-sm mx-auto">
            No hay equipos que coincidan con los filtros aplicados. Intenta ajustar el término de búsqueda o la categoría.
          </p>
          {canEdit && (
            <button
              onClick={onOpenNewAsset}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-bh-blue text-white shadow-sm hover:bg-[#0c6ea5]"
            >
              <Plus className="w-4 h-4" /> Registrar nuevo artículo
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table View (Hidden on mobile) */}
          <div className="hidden md:block bg-white rounded-3xl border border-bh-line shadow-subtle overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-bh-soft/80 text-bh-navy font-bold border-b border-bh-line">
                  <tr>
                    <th className="py-3.5 px-4">Código / Foto</th>
                    <th className="py-3.5 px-4">Nombre y Modelo</th>
                    <th className="py-3.5 px-4">Categoría</th>
                    <th className="py-3.5 px-4">Serial / MAC</th>
                    <th className="py-3.5 px-4">Ubicación en Edificio</th>
                    <th className="py-3.5 px-4 text-center">Estado</th>
                    <th className="py-3.5 px-4 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bh-line/60">
                  {assets.map((asset) => (
                    <tr
                      key={asset.id}
                      onClick={() => onOpenAssetDetail(asset.id)}
                      className="hover:bg-bh-soft/60 cursor-pointer transition-colors group"
                    >
                      {/* Code & Photo */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-bh-soft border border-bh-line shrink-0 flex items-center justify-center">
                            {asset.photos && asset.photos.filter(p => !p.file_path.includes('default-asset') && !p.file_path.includes('bluehawk-logo')).length > 0 ? (
                              <img src={asset.photos.filter(p => !p.file_path.includes('default-asset') && !p.file_path.includes('bluehawk-logo'))[0].file_path} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center bg-bh-soft text-bh-muted/60">
                                <Camera className="w-4 h-4" />
                              </div>
                            )}
                          </div>
                          <div>
                            <span className="font-mono font-bold text-bh-deep text-xs block">{asset.internal_code}</span>
                          </div>
                        </div>
                      </td>

                      {/* Name & Model */}
                      <td className="py-3 px-4">
                        <p className="font-bold text-bh-navy group-hover:text-bh-blue transition-colors line-clamp-1">
                          {asset.name}
                        </p>
                        <p className="text-[11px] text-bh-muted truncate mt-0.5">
                          {asset.brand} {asset.model ? `· ${asset.model}` : ''}
                        </p>
                      </td>

                      {/* Category */}
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-bh-ink">
                        {asset.category?.name || 'General'}
                      </td>

                      {/* Serial / MAC */}
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px]">
                        {asset.serial_number ? (
                          <div className="flex items-center gap-1 text-bh-ink">
                            <span>{asset.serial_number}</span>
                            <button
                              onClick={(e) => copyToClipboard(e, asset.serial_number!)}
                              title="Copiar serial"
                              className="text-bh-muted hover:text-bh-blue p-0.5"
                            >
                              {copiedSerial === asset.serial_number ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            </button>
                          </div>
                        ) : (
                          <span className="text-bh-muted italic text-[10px]">Sin serial</span>
                        )}
                        {asset.mac_address && (
                          <span className="text-[10px] text-bh-muted block mt-0.5">{asset.mac_address}</span>
                        )}
                      </td>

                      {/* Location */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 text-bh-ink text-[11px]">
                          <MapPin className="w-3.5 h-3.5 text-bh-blue shrink-0" />
                          <span className="truncate max-w-[200px]" title={asset.location?.full_path}>
                            {asset.location?.floor} · {asset.location?.room_or_office}
                          </span>
                        </div>
                        {asset.location?.rack_or_shelf && (
                          <span className="text-[10px] text-bh-muted block ml-5">{asset.location.rack_or_shelf}</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold border ${getStatusBadge(asset.status)}`}>
                          {asset.status}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => onOpenAssetDetail(asset.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-bh-soft group-hover:bg-bh-blue group-hover:text-white text-bh-navy font-semibold text-[11px] transition-all"
                        >
                          Ver ficha
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked Cards View (Shown on mobile only) */}
          <div className="md:hidden space-y-3">
            {assets.map((asset) => (
              <div
                key={asset.id}
                onClick={() => onOpenAssetDetail(asset.id)}
                className="bg-white rounded-2xl p-4 border border-bh-line shadow-subtle ios-press active:bg-bh-soft/80 transition-all cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  {/* Photo or SIN IMAGEN placeholder */}
                  <div className="w-16 h-16 rounded-2xl bg-bh-soft border border-bh-line shrink-0 overflow-hidden flex items-center justify-center">
                    {asset.photos && asset.photos.filter(p => !p.file_path.includes('default-asset') && !p.file_path.includes('bluehawk-logo')).length > 0 ? (
                      <img src={asset.photos.filter(p => !p.file_path.includes('default-asset') && !p.file_path.includes('bluehawk-logo'))[0].file_path} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-bh-soft to-bh-line/40 text-center p-1">
                        <Camera className="w-5 h-5 text-bh-muted/60 mb-0.5" />
                        <span className="text-[8px] font-black uppercase tracking-wider text-bh-muted">SIN IMAGEN</span>
                      </div>
                    )}
                  </div>

                  {/* Main Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-bh-deep text-xs">{asset.internal_code}</span>
                      </div>
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(asset.status)}`}>
                        {asset.status}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-bh-navy mt-1 line-clamp-1">
                      {asset.name}
                    </h4>

                    <p className="text-xs text-bh-muted truncate">
                      {asset.brand} {asset.model ? `· ${asset.model}` : ''}
                    </p>
                  </div>
                </div>

                {/* Card Footer with Location and Serial */}
                <div className="mt-3 pt-2.5 border-t border-bh-line/60 flex items-center justify-between text-[11px] text-bh-ink">
                  <div className="flex items-center gap-1 truncate max-w-[65%]">
                    <MapPin className="w-3.5 h-3.5 text-bh-blue shrink-0" />
                    <span className="truncate">{asset.location?.room_or_office || asset.location?.floor}</span>
                  </div>

                  {asset.serial_number && (
                    <div className="flex items-center gap-1 font-mono text-[10px] text-bh-muted bg-bh-soft px-2 py-0.5 rounded-full">
                      <span>SN: {asset.serial_number}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

    </div>
  );
};
