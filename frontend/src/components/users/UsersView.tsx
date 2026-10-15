import React, { useState, useEffect } from 'react';
import { 
  Users as UsersIcon, 
  Plus, 
  Search, 
  Shield, 
  Mail, 
  CheckCircle2, 
  XCircle, 
  Edit3, 
  UserCheck, 
  UserX, 
  Loader2, 
  Calendar,
  AlertCircle
} from 'lucide-react';
import { User, UserRole } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { UserFormModal } from './UserFormModal';

export const UsersView: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<User | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getUsers();
      setUsers(data);
    } catch (err: any) {
      setError(err.message || 'Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleOpenCreate = () => {
    setUserToEdit(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (u: User) => {
    setUserToEdit(u);
    setModalOpen(true);
  };

  const handleToggleActive = async (u: User) => {
    if (u.id === currentUser?.id) {
      alert('No puedes desactivar tu propia cuenta activa de Administrador.');
      return;
    }
    const action = u.is_active ? 'desactivar' : 'activar';
    if (!confirm(`¿Estás seguro de que deseas ${action} el acceso para @${u.username}?`)) {
      return;
    }

    try {
      const updated = await api.updateUser(u.id, { is_active: !u.is_active });
      setUsers(prev => prev.map(item => item.id === updated.id ? updated : item));
    } catch (err: any) {
      alert(err.message || `Error al ${action} usuario`);
    }
  };

  const handleUserSaved = (savedUser: User) => {
    setUsers(prev => {
      const exists = prev.some(u => u.id === savedUser.id);
      if (exists) {
        return prev.map(u => u.id === savedUser.id ? savedUser : u);
      } else {
        return [...prev, savedUser];
      }
    });
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = 
      u.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesRole = selectedRole === 'all' || u.role === selectedRole;
    return matchesSearch && matchesRole;
  });

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-bh-navy text-white shadow-xs">
            <Shield className="w-3 h-3 text-bh-sky" />
            <span>Administrador</span>
          </span>
        );
      case 'encargado':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
            <span>Encargado Inv.</span>
          </span>
        );
      case 'tecnico':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span>Técnico de Campo</span>
          </span>
        );
      case 'consulta':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
            <span>Auditor / Consulta</span>
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 pb-20 sm:pb-12 animate-in fade-in duration-200">
      
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-bh-line shadow-ios">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-bh-blue/10 flex items-center justify-center text-bh-blue shadow-inner">
            <UsersIcon className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black text-bh-navy tracking-tight">
                Gestión de Usuarios y Accesos
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-bh-soft text-bh-navy border border-bh-line">
                {users.length} {users.length === 1 ? 'cuenta' : 'cuentas'}
              </span>
            </div>
            <p className="text-xs text-bh-muted font-medium mt-0.5">
              Control de identidades, privilegios RBAC y credenciales del personal de Blue Hawk
            </p>
          </div>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold text-white bg-bh-blue hover:bg-[#0c6ea5] transition-all shadow-sm shadow-bh-blue/25 ios-press shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo Usuario</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-bh-muted">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nombre, usuario (@cmendoza) o correo..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-bh-line text-xs font-medium text-bh-navy placeholder-bh-muted focus:outline-none focus:ring-2 focus:ring-bh-blue focus:border-transparent shadow-xs transition-all"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { key: 'all', label: 'Todos los Roles' },
            { key: 'admin', label: 'Admin' },
            { key: 'tecnico', label: 'Técnicos' },
            { key: 'encargado', label: 'Encargados' },
            { key: 'consulta', label: 'Consulta' }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setSelectedRole(tab.key)}
              className={`px-3 py-2 rounded-full text-xs font-bold transition-all shrink-0 ${
                selectedRole === tab.key
                  ? 'bg-bh-navy text-white shadow-xs'
                  : 'bg-white text-bh-muted hover:text-bh-navy border border-bh-line'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Users Table / Card List */}
      <div className="bg-white rounded-3xl border border-bh-line shadow-ios overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="w-8 h-8 text-bh-blue animate-spin" />
            <p className="text-xs text-bh-muted font-medium">Cargando directorio de usuarios...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center">
            <UsersIcon className="w-10 h-10 text-bh-muted/60 mx-auto mb-2" />
            <h4 className="text-sm font-bold text-bh-navy">No se encontraron usuarios</h4>
            <p className="text-xs text-bh-muted mt-1">
              {searchQuery ? 'Prueba ajustando los términos de búsqueda' : 'Comienza registrando un nuevo colaborador'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-bh-line bg-bh-soft/50 text-[11px] font-bold text-bh-muted uppercase tracking-wider">
                  <th className="py-3 px-5">Colaborador</th>
                  <th className="py-3 px-4">Rol Asignado</th>
                  <th className="py-3 px-4">Correo Corporativo</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bh-line text-xs">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentUser?.id;

                  return (
                    <tr key={u.id} className="hover:bg-bh-soft/40 transition-colors">
                      
                      {/* Name & Username */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-bh-soft border border-bh-line flex items-center justify-center text-bh-navy font-bold text-xs shrink-0 shadow-inner">
                            {u.full_name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-bh-navy">{u.full_name}</span>
                              {isSelf && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-bh-blue/10 text-bh-blue font-bold">
                                  Tú
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-bh-muted font-medium">@{u.username}</span>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="py-3.5 px-4">
                        {getRoleBadge(u.role)}
                      </td>

                      {/* Email */}
                      <td className="py-3.5 px-4 text-bh-ink">
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <Mail className="w-3.5 h-3.5 text-bh-muted shrink-0" />
                          <span>{u.email}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {u.is_active ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 text-[11px] font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Activo</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-600 text-[11px] font-bold">
                            <XCircle className="w-3.5 h-3.5 text-rose-500" />
                            <span>Suspendido</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          
                          {/* Edit Button */}
                          <button
                            onClick={() => handleOpenEdit(u)}
                            title="Editar usuario o cambiar contraseña"
                            className="p-1.5 rounded-xl text-bh-muted hover:text-bh-navy hover:bg-bh-soft transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          {/* Toggle Active Button (disabled for self) */}
                          <button
                            onClick={() => handleToggleActive(u)}
                            disabled={isSelf}
                            title={isSelf ? 'No puedes suspender tu propia cuenta' : (u.is_active ? 'Suspender cuenta' : 'Reactivar cuenta')}
                            className={`p-1.5 rounded-xl transition-colors ${
                              isSelf 
                                ? 'text-slate-300 cursor-not-allowed' 
                                : u.is_active 
                                  ? 'text-rose-500 hover:bg-rose-50' 
                                  : 'text-emerald-600 hover:bg-emerald-50'
                            }`}
                          >
                            {u.is_active ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                          </button>

                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* User Form Modal */}
      <UserFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        userToEdit={userToEdit}
        onSaved={handleUserSaved}
        currentUserId={currentUser?.id}
      />

    </div>
  );
};
