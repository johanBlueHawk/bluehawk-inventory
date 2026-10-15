import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Plus, Shield, Download, User as UserIcon, Check, QrCode, FileText, LogOut, Users } from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenNewAsset: () => void;
  onOpenImportExport: () => void;
  onOpenQrScanner: () => void;
  onOpenPolicies: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenNewAsset,
  onOpenImportExport,
  onOpenQrScanner,
  onOpenPolicies
}) => {
  const { user, logout, canEdit, isAdmin } = useAuth();
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 ios-backdrop border-b border-bh-line transition-all duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-2.5 cursor-pointer shrink-0 mr-3 lg:mr-6" onClick={() => setActiveTab('dashboard')}>
            <img 
              src="/bluehawk-logo.png" 
              alt="Blue Hawk Technologies Logo" 
              className="h-8 sm:h-9 w-auto object-contain drop-shadow-sm" 
            />
            <div className="hidden lg:flex items-center border-l border-bh-line pl-3 ml-1">
              <span className="text-xs font-bold text-bh-navy tracking-tight whitespace-nowrap">Inventario</span>
            </div>
          </div>

          {/* Desktop Pill Navigation */}
          <nav className="hidden md:flex items-center bg-bh-soft p-1 rounded-full border border-bh-line shadow-inner shrink-0">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-180 whitespace-nowrap ${
                activeTab === 'dashboard'
                  ? 'bg-gradient-to-r from-bh-navy to-bh-deep text-white shadow-sm'
                  : 'text-bh-ink hover:text-bh-navy hover:bg-white/60'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('inventario')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-180 whitespace-nowrap ${
                activeTab === 'inventario'
                  ? 'bg-gradient-to-r from-bh-navy to-bh-deep text-white shadow-sm'
                  : 'text-bh-ink hover:text-bh-navy hover:bg-white/60'
              }`}
            >
              Inventario
            </button>
            <button
              onClick={() => setActiveTab('ubicaciones')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-180 whitespace-nowrap ${
                activeTab === 'ubicaciones'
                  ? 'bg-gradient-to-r from-bh-navy to-bh-deep text-white shadow-sm'
                  : 'text-bh-ink hover:text-bh-navy hover:bg-white/60'
              }`}
            >
              Ubicaciones
            </button>
            <button
              onClick={() => setActiveTab('categorias')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-180 whitespace-nowrap ${
                activeTab === 'categorias'
                  ? 'bg-gradient-to-r from-bh-navy to-bh-deep text-white shadow-sm'
                  : 'text-bh-ink hover:text-bh-navy hover:bg-white/60'
              }`}
            >
              Categorías
            </button>
            {isAdmin && (
              <button
                onClick={() => setActiveTab('usuarios')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-180 whitespace-nowrap ${
                  activeTab === 'usuarios'
                    ? 'bg-gradient-to-r from-bh-navy to-bh-deep text-white shadow-sm'
                    : 'text-bh-ink hover:text-bh-navy hover:bg-white/60'
                }`}
              >
                Usuarios
              </button>
            )}
          </nav>

          {/* Action Buttons & User Menu (with clear separator from nav) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-3 lg:ml-6 pl-2 sm:pl-4 border-l border-bh-line/80">
            
            {/* QR Scanner Quick Button */}
            <button
              onClick={onOpenQrScanner}
              title="Escanear Código QR con Cámara"
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-xs font-semibold text-bh-navy bg-bh-soft hover:bg-bh-line/70 border border-bh-line transition-all shadow-xs shrink-0 whitespace-nowrap cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-bh-blue shrink-0" />
              <span>Escanear QR</span>
            </button>

            {/* Import / Export Button */}
            <button
              onClick={onOpenImportExport}
              title="Importar o Exportar CSV"
              className="hidden lg:inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-xs font-semibold text-bh-ink bg-bh-soft hover:bg-bh-line/60 border border-bh-line transition-all shrink-0 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-bh-blue shrink-0" />
              <span>CSV</span>
            </button>

            {/* Policies Button */}
            <button
              onClick={onOpenPolicies}
              title="Políticas Corporativas de Privacidad, Seguridad y Uso"
              className="hidden lg:inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-xs font-semibold text-bh-ink bg-bh-soft hover:bg-bh-line/60 border border-bh-line transition-all shrink-0 whitespace-nowrap cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-bh-blue shrink-0" />
              <span>Políticas</span>
            </button>

            {/* Primary Action Button (New Asset) */}
            {canEdit && (
              <button
                onClick={onOpenNewAsset}
                className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full text-xs font-bold text-white bg-bh-blue hover:bg-[#0c6ea5] shadow-sm shadow-bh-blue/25 ios-press focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-bh-blue shrink-0 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Nuevo Inventario</span>
                <span className="sm:hidden">Nuevo</span>
              </button>
            )}

            {/* User Profile Pill */}
            <div className="relative shrink-0">
              <button
                onClick={() => setRoleMenuOpen(!roleMenuOpen)}
                className="flex items-center gap-2 px-3 h-9 rounded-full bg-bh-soft hover:bg-bh-line/60 border border-bh-line text-xs text-bh-ink font-medium transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <div className="w-6 h-6 rounded-full bg-bh-navy text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                  {user?.full_name ? user.full_name.split(' ').map(n => n[0]).slice(0, 2).join('') : 'U'}
                </div>
                <div className="text-left hidden sm:block leading-none">
                  <span className="capitalize font-bold text-bh-navy text-xs block leading-tight">
                    {user?.full_name.split(' ')[0]}
                  </span>
                  <span className="text-[10px] text-bh-muted block capitalize leading-tight mt-0.5">
                    {user?.role}
                  </span>
                </div>
              </button>

              {roleMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setRoleMenuOpen(false)}></div>
                  <div className="absolute right-0 mt-2 w-64 rounded-3xl bg-white border border-bh-line shadow-2xl p-2 z-50 animate-in fade-in-50 zoom-in-95">
                    
                    {/* User Info Header */}
                    <div className="px-3.5 py-3 rounded-2xl bg-bh-soft/80 border border-bh-line/70 mb-1">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-bh-navy text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs">
                          {user?.full_name ? user.full_name.split(' ').map(n => n[0]).slice(0, 2).join('') : 'U'}
                        </div>
                        <div className="overflow-hidden">
                          <p className="text-xs font-bold text-bh-navy truncate">{user?.full_name}</p>
                          <p className="text-[11px] text-bh-muted font-medium truncate">@{user?.username}</p>
                        </div>
                      </div>
                      <div className="mt-2 pt-2 border-t border-bh-line/60 flex items-center justify-between text-[10px]">
                        <span className="text-bh-muted font-medium">Rol activo:</span>
                        <span className="font-bold text-bh-navy uppercase tracking-wider bg-white px-2 py-0.5 rounded-full border border-bh-line">
                          {user?.role}
                        </span>
                      </div>
                    </div>

                    {/* Navigation inside user menu */}
                    <div className="space-y-0.5">
                      {isAdmin && (
                        <button
                          onClick={() => {
                            setRoleMenuOpen(false);
                            setActiveTab('usuarios');
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-bh-navy hover:bg-bh-soft flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5 text-bh-blue" />
                          <span>Gestionar Colaboradores</span>
                        </button>
                      )}

                      <button
                        onClick={() => {
                          setRoleMenuOpen(false);
                          onOpenPolicies();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-bh-navy hover:bg-bh-soft flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-bh-blue" />
                        <span>Políticas y Normativa</span>
                      </button>
                    </div>

                    {/* Logout Button */}
                    <div className="pt-1 mt-1 border-t border-bh-line/60">
                      <button
                        onClick={() => {
                          setRoleMenuOpen(false);
                          logout();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5 text-rose-500" />
                        <span>Cerrar Sesión</span>
                      </button>
                    </div>

                  </div>
                </>
              )}
            </div>

          </div>

        </div>
      </div>
    </header>
  );
};
