import React from 'react';
import { LayoutDashboard, Package, Plus, MapPin, Download, QrCode } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface MobileNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenNewAsset: () => void;
  onOpenImportExport: () => void;
  onOpenQrScanner: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenNewAsset,
  onOpenImportExport,
  onOpenQrScanner
}) => {
  const { canEdit } = useAuth();

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-4 pb-4 pt-1 pointer-events-none">
      <nav className="pointer-events-auto max-w-md mx-auto bg-white/95 ios-backdrop border border-bh-line/80 shadow-sheet rounded-full p-1.5 flex items-center justify-around">
        
        {/* Dashboard */}
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center justify-center w-14 h-12 rounded-full transition-colors ${
            activeTab === 'dashboard' ? 'text-bh-blue' : 'text-bh-muted hover:text-bh-ink'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[10px] font-semibold mt-0.5">Inicio</span>
        </button>

        {/* Inventario */}
        <button
          onClick={() => setActiveTab('inventario')}
          className={`flex flex-col items-center justify-center w-14 h-12 rounded-full transition-colors ${
            activeTab === 'inventario' ? 'text-bh-blue' : 'text-bh-muted hover:text-bh-ink'
          }`}
        >
          <Package className="w-5 h-5" />
          <span className="text-[10px] font-semibold mt-0.5">Equipos</span>
        </button>

        {/* Floating Quick Action (Nuevo) */}
        {canEdit && (
          <button
            onClick={onOpenNewAsset}
            className="flex items-center justify-center w-12 h-12 rounded-full bg-bh-blue text-white shadow-lg shadow-bh-blue/30 ios-press -mt-4 border-2 border-white focus:outline-none"
            title="Registrar nuevo equipo"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        )}

        {/* Ubicaciones */}
        <button
          onClick={() => setActiveTab('ubicaciones')}
          className={`flex flex-col items-center justify-center w-14 h-12 rounded-full transition-colors ${
            activeTab === 'ubicaciones' ? 'text-bh-blue' : 'text-bh-muted hover:text-bh-ink'
          }`}
        >
          <MapPin className="w-5 h-5" />
          <span className="text-[10px] font-semibold mt-0.5">Edificio</span>
        </button>

        {/* Escanear QR */}
        <button
          onClick={onOpenQrScanner}
          className="flex flex-col items-center justify-center w-14 h-12 rounded-full text-bh-navy hover:text-bh-blue transition-colors"
          title="Escanear código QR"
        >
          <QrCode className="w-5 h-5 text-bh-blue" />
          <span className="text-[10px] font-bold mt-0.5">Escanear</span>
        </button>

      </nav>
    </div>
  );
};
