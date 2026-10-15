import React from 'react';
import { DashboardStats, AssetStatus } from '../../types';
import { 
  Boxes, 
  CheckCircle2, 
  Archive, 
  UserCheck, 
  AlertTriangle, 
  Wrench, 
  Plus, 
  Camera, 
  Download, 
  ArrowRight,
  Clock,
  Building2,
  Tag
} from 'lucide-react';

interface DashboardViewProps {
  stats: DashboardStats | null;
  loading: boolean;
  onSelectStatus: (status: AssetStatus | 'Todos') => void;
  onOpenNewAsset: () => void;
  onOpenImportExport: () => void;
  onOpenAssetDetail: (id: number) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  loading,
  onSelectStatus,
  onOpenNewAsset,
  onOpenImportExport,
  onOpenAssetDetail
}) => {
  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-bh-blue"></div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-6 bg-white rounded-3xl border border-bh-line shadow-subtle">
        <AlertTriangle className="w-10 h-10 text-amber-500 mb-3" />
        <h3 className="text-base font-bold text-bh-navy mb-1">No se pudieron cargar las estadísticas</h3>
        <p className="text-xs text-bh-muted mb-4 max-w-sm">Verifique la conexión con el servidor de inventario o inicie sesión nuevamente.</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-bh-blue text-white text-xs font-semibold rounded-xl hover:bg-bh-navy transition-all shadow-sm cursor-pointer"
        >
          Reintentar Carga
        </button>
      </div>
    );
  }

  const { counters, recent_assets, recent_activities } = stats;

  const cards = [
    {
      title: 'Total de Artículos',
      count: counters.total,
      status: 'Todos' as const,
      icon: Boxes,
      color: 'from-bh-navy to-bh-deep text-white',
      badge: 'Inventario total',
      badgeColor: 'bg-white/20 text-white'
    },
    {
      title: 'Artículos Activos',
      count: counters.activo,
      status: 'Activo' as const,
      icon: CheckCircle2,
      color: 'from-emerald-600 to-teal-700 text-white',
      badge: 'En operación',
      badgeColor: 'bg-white/20 text-white'
    },
    {
      title: 'En Almacén',
      count: counters.en_almacen,
      status: 'En almacén' as const,
      icon: Archive,
      color: 'from-blue-600 to-indigo-700 text-white',
      badge: 'Disponibles',
      badgeColor: 'bg-white/20 text-white'
    },
    {
      title: 'Asignados a Personal',
      count: counters.asignado,
      status: 'Asignado' as const,
      icon: UserCheck,
      color: 'from-sky-500 to-cyan-600 text-white',
      badge: 'Responsable directo',
      badgeColor: 'bg-white/20 text-white'
    },
    {
      title: 'En Reparación',
      count: counters.en_reparacion,
      status: 'En reparación' as const,
      icon: Wrench,
      color: 'from-amber-500 to-orange-600 text-white',
      badge: 'Taller / Garantía',
      badgeColor: 'bg-white/20 text-white'
    },
    {
      title: 'Artículos Dañados',
      count: counters.danado,
      status: 'Dañado' as const,
      icon: AlertTriangle,
      color: 'from-rose-600 to-red-700 text-white',
      badge: 'Requiere acción',
      badgeColor: 'bg-white/20 text-white'
    },
  ];

  return (
    <div className="space-y-6 pb-20 md:pb-8">
      
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-bh-navy via-bh-deep to-bh-blue p-6 sm:p-8 text-white shadow-ios">
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-2 mb-2">
            <Building2 className="w-5 h-5 text-bh-sky" />
            <span className="text-xs font-bold uppercase tracking-wider text-bh-sky">Edificio Blue Hawk · Panel de Control</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Control Operativo de Infraestructura
          </h1>
          <p className="mt-2 text-sm sm:text-base text-bh-sky/90 leading-relaxed">
            Administración centralizada de equipos, servidores, redes y mobiliario del edificio. Optimizado para trabajo de escritorio y registro rápido con cámara en campo.
          </p>
          
          {/* Quick actions inline */}
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              onClick={onOpenNewAsset}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-white text-bh-navy hover:bg-bh-soft transition-all ios-press shadow-sm"
            >
              <Plus className="w-4 h-4 text-bh-blue" />
              Nuevo Artículo
            </button>
            <button
              onClick={onOpenNewAsset}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-bh-blue/40 text-white hover:bg-bh-blue/60 border border-white/20 transition-all ios-press"
            >
              <Camera className="w-4 h-4 text-bh-sky" />
              Captura con Foto
            </button>
            <button
              onClick={onOpenImportExport}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-bh-blue/40 text-white hover:bg-bh-blue/60 border border-white/20 transition-all ios-press"
            >
              <Download className="w-4 h-4 text-bh-sky" />
              Exportar CSV
            </button>
          </div>
        </div>

        {/* Decorative banner logo - enhanced clarity and presence */}
        <div className="absolute right-4 lg:right-8 top-1/2 -translate-y-1/2 pointer-events-none hidden md:flex items-center justify-center select-none">
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-3xl p-4 lg:p-5 shadow-ios">
            <img 
              src="/bluehawk-logo.png" 
              alt="Blue Hawk Technologies Logo" 
              className="w-56 lg:w-72 h-auto object-contain drop-shadow-md" 
            />
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-sm font-bold uppercase tracking-wider text-bh-navy">Estado del Inventario</h2>
          <span className="text-xs text-bh-muted">Clic en una tarjeta para filtrar</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.title}
                onClick={() => onSelectStatus(c.status)}
                className={`group relative overflow-hidden rounded-2xl p-4 text-left shadow-subtle hover:shadow-ios transition-all duration-200 ios-press bg-gradient-to-br ${c.color}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${c.badgeColor}`}>
                    {c.badge}
                  </span>
                  <Icon className="w-4 h-4 opacity-80 group-hover:scale-110 transition-transform" />
                </div>
                <div className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums">
                  {c.count}
                </div>
                <div className="text-xs font-medium opacity-90 mt-1 truncate">
                  {c.title}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Two Column Layout: Recent Assets & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Latest Assets */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-bh-line shadow-subtle flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-bh-line">
              <div className="flex items-center gap-2">
                <Boxes className="w-4 h-4 text-bh-blue" />
                <h3 className="text-sm font-bold text-bh-navy uppercase tracking-wider">Últimos Artículos Registrados</h3>
              </div>
              <button
                onClick={() => onSelectStatus('Todos')}
                className="text-xs font-semibold text-bh-blue hover:underline inline-flex items-center gap-1"
              >
                Ver todos <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="divide-y divide-bh-line/60 mt-1">
              {recent_assets.map((asset) => (
                <div
                  key={asset.id}
                  onClick={() => onOpenAssetDetail(asset.id)}
                  className="py-3 flex items-center justify-between hover:bg-bh-soft/80 px-2 rounded-xl cursor-pointer transition-colors"
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-bh-deep">{asset.internal_code}</span>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-bh-navy truncate mt-0.5">
                      {asset.name}
                    </p>
                    <p className="text-[11px] text-bh-muted truncate">
                      {asset.location || 'Sin ubicación'}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      asset.status === 'Activo' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                      asset.status === 'En almacén' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                      asset.status === 'Asignado' ? 'bg-sky-50 text-sky-700 border border-sky-200' :
                      asset.status === 'Dañado' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                      asset.status === 'En reparación' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                      'bg-gray-50 text-gray-700 border border-gray-200'
                    }`}>
                      {asset.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Audit Timeline */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-bh-line shadow-subtle flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-bh-line">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-bh-blue" />
                <h3 className="text-sm font-bold text-bh-navy uppercase tracking-wider">Historial de Auditoría Reciente</h3>
              </div>
              <span className="text-[11px] text-bh-muted">Registro inmutable</span>
            </div>

            <div className="divide-y divide-bh-line/60 mt-1">
              {recent_activities.map((log) => (
                <div key={log.id} className="py-3 px-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-bh-navy">{log.user_name}</span>
                    <span className="text-bh-muted font-mono">
                      {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                      log.action === 'CREATE' ? 'bg-emerald-100 text-emerald-800' :
                      log.action === 'UPDATE' ? 'bg-blue-100 text-blue-800' :
                      log.action === 'STATUS_CHANGE' ? 'bg-amber-100 text-amber-800' :
                      'bg-rose-100 text-rose-800'
                    }`}>
                      {log.action}
                    </span>
                    <span className="text-xs font-medium text-bh-ink truncate">
                      {log.field_name ? `${log.field_name}: ` : ''} {log.new_value || 'Cambio registrado'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
