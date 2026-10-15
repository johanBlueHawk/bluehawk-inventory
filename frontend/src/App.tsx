import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { api } from './services/api';
import { Asset, Category, Location, DashboardStats, AssetStatus } from './types';
import { Header } from './components/layout/Header';
import { MobileNav } from './components/layout/MobileNav';
import { DashboardView } from './components/dashboard/DashboardView';
import { InventoryView } from './components/inventory/InventoryView';
import { LocationsView } from './components/locations/LocationsView';
import { CategoriesView } from './components/categories/CategoriesView';
import { AssetFormModal } from './components/inventory/AssetFormModal';
import { AssetDetailModal } from './components/inventory/AssetDetailModal';
import { ImportExportModal } from './components/inventory/ImportExportModal';
import { QrScannerModal } from './components/qr/QrScannerModal';
import { PoliciesModal } from './components/legal/PoliciesModal';
import { LoginView } from './components/auth/LoginView';
import { UsersView } from './components/users/UsersView';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

const MainApp: React.FC = () => {
  const { user, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [assets, setAssets] = useState<Asset[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>('Todos');
  const [selectedLocation, setSelectedLocation] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState('date_desc');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedAssetDetail, setSelectedAssetDetail] = useState<Asset | null>(null);
  const [isImportExportOpen, setIsImportExportOpen] = useState(false);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [isPoliciesOpen, setIsPoliciesOpen] = useState(false);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [catsRes, locsRes, statsRes] = await Promise.allSettled([
        api.getCategories(),
        api.getLocations(),
        api.getDashboardStats()
      ]);
      if (catsRes.status === 'fulfilled') setCategories(catsRes.value);
      if (locsRes.status === 'fulfilled') setLocations(locsRes.value);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value);
    } catch (err) {
      console.error('Error loading initial data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAssets = useCallback(async () => {
    try {
      const items = await api.getAssets({
        query: searchQuery,
        category_id: selectedCategory || undefined,
        location_id: selectedLocation || undefined,
        status: selectedStatus,
        sort_by: sortBy
      });
      setAssets(items);
    } catch (err) {
      console.error(err);
    }
  }, [searchQuery, selectedCategory, selectedLocation, selectedStatus, sortBy]);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, loadData]);

  useEffect(() => {
    if (user) {
      loadAssets();
    }
  }, [user, loadAssets]);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const codeParam = urlParams.get('code');
    if (codeParam) {
      api.getAssetByCode(codeParam)
        .then((found) => {
          setSelectedAssetDetail(found);
          setIsDetailOpen(true);
        })
        .catch((err) => {
          console.warn('URL code auto-open failed:', err);
        });
    }
  }, []);

  const handleOpenAssetDetail = async (id: number) => {
    try {
      const full = await api.getAsset(id);
      setSelectedAssetDetail(full);
      setIsDetailOpen(true);
    } catch (err: any) {
      showToast(err.message || 'Error abriendo ficha del artículo');
    }
  };

  const handleCreateSuccess = (newAsset: Asset) => {
    showToast(`Artículo ${newAsset.internal_code} registrado correctamente`);
    loadAssets();
    api.getDashboardStats().then(setStats);
  };

  const handleEditAsset = (asset: Asset) => {
    setEditingAsset(asset);
    setIsFormOpen(true);
  };

  const handleStatusCardClick = (status: AssetStatus | 'Todos') => {
    setSelectedStatus(status);
    setActiveTab('inventario');
  };

  const handleLocationSelect = (locId: number) => {
    setSelectedLocation(locId);
    setActiveTab('inventario');
  };

  const handleCategorySelect = (catId: number) => {
    setSelectedCategory(catId);
    setActiveTab('inventario');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#121c2e] via-[#1b2a43] to-[#14233a] flex flex-col items-center justify-center p-4">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-white/10 p-2.5 flex items-center justify-center border border-white/20 animate-pulse">
            <img src="/bluehawk-logo.png" alt="Blue Hawk Logo" className="w-full h-full object-contain" />
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-bh-sky tracking-wider">
            <Loader2 className="w-4 h-4 animate-spin text-bh-blue" />
            <span>Iniciando BlueHawk Inventory...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginView onOpenPolicies={() => setIsPoliciesOpen(true)} />
        <PoliciesModal
          isOpen={isPoliciesOpen}
          onClose={() => setIsPoliciesOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f8fb]">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 p-3.5 rounded-2xl bg-bh-navy text-white text-xs font-semibold shadow-ios flex items-center gap-2 animate-in slide-in-from-top-3 border border-bh-line/20">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenNewAsset={() => {
          setEditingAsset(null);
          setIsFormOpen(true);
        }}
        onOpenImportExport={() => setIsImportExportOpen(true)}
        onOpenQrScanner={() => setIsQrScannerOpen(true)}
        onOpenPolicies={() => setIsPoliciesOpen(true)}
      />

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        
        {activeTab === 'dashboard' && (
          <DashboardView
            stats={stats}
            loading={loading}
            onSelectStatus={handleStatusCardClick}
            onOpenNewAsset={() => {
              setEditingAsset(null);
              setIsFormOpen(true);
            }}
            onOpenImportExport={() => setIsImportExportOpen(true)}
            onOpenAssetDetail={handleOpenAssetDetail}
          />
        )}

        {activeTab === 'inventario' && (
          <InventoryView
            assets={assets}
            categories={categories}
            locations={locations}
            loading={loading}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            selectedStatus={selectedStatus}
            setSelectedStatus={setSelectedStatus}
            selectedLocation={selectedLocation}
            setSelectedLocation={setSelectedLocation}
            sortBy={sortBy}
            setSortBy={setSortBy}
            onOpenAssetDetail={handleOpenAssetDetail}
            onOpenNewAsset={() => {
              setEditingAsset(null);
              setIsFormOpen(true);
            }}
          />
        )}

        {activeTab === 'ubicaciones' && (
          <LocationsView
            locations={locations}
            onSelectLocation={handleLocationSelect}
            onLocationCreated={() => {
              showToast('Ubicación física registrada correctamente');
              loadData();
            }}
          />
        )}

        {activeTab === 'categorias' && (
          <CategoriesView
            categories={categories}
            onSelectCategory={handleCategorySelect}
            onCategoryCreated={() => {
              showToast('Categoría registrada correctamente');
              loadData();
            }}
          />
        )}

        {activeTab === 'usuarios' && (
          <UsersView />
        )}

        {!['dashboard', 'inventario', 'ubicaciones', 'categorias', 'usuarios'].includes(activeTab) && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8">
            <div className="text-6xl font-bold text-neutral-300 dark:text-neutral-700 mb-4">404</div>
            <h2 className="text-xl font-semibold text-neutral-700 dark:text-neutral-300 mb-2">Página no encontrada</h2>
            <p className="text-neutral-500 dark:text-neutral-400 mb-6">La sección que buscas no existe o fue removida.</p>
            <button
              onClick={() => setActiveTab('dashboard')}
              className="px-5 py-2.5 bg-neutral-900 text-white rounded-full text-sm font-semibold hover:bg-neutral-800 transition-colors dark:bg-white dark:text-neutral-900"
            >
              Volver al Inicio
            </button>
          </div>
        )}
      </main>

      {/* Mobile Floating Bottom Bar */}
      <MobileNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenNewAsset={() => {
          setEditingAsset(null);
          setIsFormOpen(true);
        }}
        onOpenImportExport={() => setIsImportExportOpen(true)}
        onOpenQrScanner={() => setIsQrScannerOpen(true)}
      />

      {/* Form Modal (Create / Edit) */}
      <AssetFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingAsset(null);
        }}
        categories={categories}
        locations={locations}
        onSuccess={handleCreateSuccess}
        editAsset={editingAsset}
      />

      {/* Detail Modal */}
      <AssetDetailModal
        asset={selectedAssetDetail}
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedAssetDetail(null);
        }}
        onEdit={handleEditAsset}
        onUpdateSuccess={(updated) => {
          setSelectedAssetDetail(updated);
          loadAssets();
          api.getDashboardStats().then(setStats);
          showToast('Artículo actualizado');
        }}
      />

      {/* Import / Export Modal */}
      <ImportExportModal
        isOpen={isImportExportOpen}
        onClose={() => setIsImportExportOpen(false)}
        onImportComplete={() => {
          loadAssets();
          api.getDashboardStats().then(setStats);
          showToast('Datos importados con éxito');
        }}
      />

      {/* QR Scanner Modal */}
      {isQrScannerOpen && (
        <QrScannerModal
          onClose={() => setIsQrScannerOpen(false)}
          onAssetFound={(found) => {
            setSelectedAssetDetail(found);
            setIsDetailOpen(true);
          }}
          categories={categories}
          locations={locations}
          onAssetCreated={(newAsset) => {
            handleCreateSuccess(newAsset);
          }}
          onEditNewFromAi={(partial) => {
            setEditingAsset(partial as Asset);
            setIsFormOpen(true);
          }}
        />
      )}

      {/* Policies & Compliance Modal */}
      <PoliciesModal
        isOpen={isPoliciesOpen}
        onClose={() => setIsPoliciesOpen(false)}
      />

      {/* Corporate Footer */}
      <footer className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 mt-8 border-t border-bh-line/60 flex flex-col sm:flex-row items-center justify-between text-xs text-bh-muted gap-3">
        <div className="flex items-center space-x-3">
          <img src="/bluehawk-logo.png" alt="Blue Hawk Technologies Logo" className="h-8 sm:h-9 w-auto object-contain" />
          <span className="font-medium">© 2026 Blue Hawk Technologies. Todos los derechos reservados.</span>
        </div>
        <div className="flex items-center space-x-4">
          <button
            type="button"
            onClick={() => setIsPoliciesOpen(true)}
            className="hover:text-bh-navy underline transition-colors font-medium"
          >
            Políticas de Privacidad y Seguridad
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => setIsPoliciesOpen(true)}
            className="hover:text-bh-navy underline transition-colors font-medium"
          >
            Uso Aceptable y Custodia de Activos
          </button>
        </div>
      </footer>

    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
};

export default App;
