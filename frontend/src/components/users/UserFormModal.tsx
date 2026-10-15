import React, { useState, useEffect } from 'react';
import { X, User as UserIcon, Mail, Shield, Lock, Check, AlertCircle, Loader2 } from 'lucide-react';
import { User, UserRole, UserCreateInput, UserUpdateInput } from '../../types';
import { api } from '../../services/api';

interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  userToEdit: User | null;
  onSaved: (user: User) => void;
  currentUserId?: number;
}

export const UserFormModal: React.FC<UserFormModalProps> = ({
  isOpen,
  onClose,
  userToEdit,
  onSaved,
  currentUserId
}) => {
  const isEditing = Boolean(userToEdit);

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('tecnico');
  const [password, setPassword] = useState('');
  const [isActive, setIsActive] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userToEdit) {
      setFullName(userToEdit.full_name);
      setUsername(userToEdit.username);
      setEmail(userToEdit.email);
      setRole(userToEdit.role);
      setPassword('');
      setIsActive(userToEdit.is_active);
    } else {
      setFullName('');
      setUsername('');
      setEmail('');
      setRole('tecnico');
      setPassword('');
      setIsActive(true);
    }
    setError(null);
  }, [userToEdit, isOpen]);

  if (!isOpen) return null;

  const isSelf = isEditing && currentUserId === userToEdit?.id;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !username.trim() || !email.trim()) {
      setError('Por favor completa todos los campos obligatorios.');
      return;
    }

    if (!isEditing && (!password.trim() || password.length < 4)) {
      setError('La contraseña inicial debe tener al menos 4 caracteres.');
      return;
    }

    try {
      setIsLoading(true);

      if (isEditing && userToEdit) {
        const updateData: UserUpdateInput = {
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          role: role,
          is_active: isActive
        };
        if (password.trim()) {
          updateData.password = password.trim();
        }
        const updated = await api.updateUser(userToEdit.id, updateData);
        onSaved(updated);
        onClose();
      } else {
        const createData: UserCreateInput = {
          full_name: fullName.trim(),
          username: username.trim().toLowerCase(),
          email: email.trim().toLowerCase(),
          role: role,
          password: password.trim(),
          is_active: isActive
        };
        const created = await api.createUser(createData);
        onSaved(created);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Error al guardar usuario.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-bh-navy/70 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg border border-bh-line overflow-hidden my-6 flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-bh-line bg-bh-soft/70 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-bh-blue/10 flex items-center justify-center text-bh-blue shadow-xs">
              <UserIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-bh-navy text-base">
                {isEditing ? 'Editar Colaborador' : 'Nuevo Usuario del Sistema'}
              </h3>
              <p className="text-xs text-bh-muted font-medium">
                {isEditing ? `Modificando credenciales de @${userToEdit?.username}` : 'Asignación de credenciales y rol de acceso'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-bh-muted hover:text-bh-navy hover:bg-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {error && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-rose-700 text-xs animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <div className="flex-1 font-medium">{error}</div>
            </div>
          )}

          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold text-bh-navy uppercase tracking-wider mb-1.5">
              Nombre Completo *
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-bh-muted">
                <UserIcon className="w-4 h-4" />
              </div>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="ej. Carlos Mendoza"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-bh-soft border border-bh-line text-xs font-medium text-bh-navy placeholder-bh-muted focus:bg-white focus:outline-none focus:ring-2 focus:ring-bh-blue focus:border-transparent transition-all"
              />
            </div>
          </div>

          {/* Username & Email Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-bh-navy uppercase tracking-wider mb-1.5">
                Nombre de Usuario *
              </label>
              <input
                type="text"
                required
                disabled={isEditing}
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s+/g, '').toLowerCase())}
                placeholder="ej. cmendoza"
                className={`w-full px-3.5 py-2.5 rounded-2xl border text-xs font-medium transition-all ${
                  isEditing
                    ? 'bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed'
                    : 'bg-bh-soft border-bh-line text-bh-navy placeholder-bh-muted focus:bg-white focus:outline-none focus:ring-2 focus:ring-bh-blue'
                }`}
              />
              {isEditing && (
                <p className="text-[10px] text-bh-muted mt-1">El identificador de usuario no puede cambiarse.</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-bh-navy uppercase tracking-wider mb-1.5">
                Correo Electrónico *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-bh-muted">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@bluehawk.tech"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-bh-soft border border-bh-line text-xs font-medium text-bh-navy placeholder-bh-muted focus:bg-white focus:outline-none focus:ring-2 focus:ring-bh-blue focus:border-transparent transition-all"
                />
              </div>
            </div>
          </div>

          {/* Role Selection */}
          <div>
            <label className="block text-xs font-bold text-bh-navy uppercase tracking-wider mb-1.5">
              Rol en el Sistema *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { key: 'tecnico', label: 'Técnico de Campo', desc: 'Altas con escáner, OCR y edición operativa' },
                { key: 'encargado', label: 'Encargado de Inventario', desc: 'Supervisión, transferencias y autorización de bajas' },
                { key: 'admin', label: 'Administrador (Admin)', desc: 'Control absoluto, gestión de usuarios y auditoría' },
                { key: 'consulta', label: 'Auditor / Consulta', desc: 'Solo lectura para balances y auditorías' }
              ].map((r) => (
                <button
                  key={r.key}
                  type="button"
                  disabled={isSelf && r.key !== 'admin'}
                  onClick={() => setRole(r.key as UserRole)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    role === r.key
                      ? 'border-bh-blue bg-bh-soft/80 ring-2 ring-bh-blue/20'
                      : 'border-bh-line bg-white hover:border-bh-blue/40'
                  } ${isSelf && r.key !== 'admin' ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-bh-navy">{r.label}</span>
                    {role === r.key && <Check className="w-3.5 h-3.5 text-bh-blue" />}
                  </div>
                  <p className="text-[10px] text-bh-muted mt-0.5">{r.desc}</p>
                </button>
              ))}
            </div>
            {isSelf && (
              <p className="text-[10px] text-amber-600 mt-1">Por seguridad, no puedes revocar tu propio rol de Administrador.</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-bold text-bh-navy uppercase tracking-wider mb-1.5">
              {isEditing ? 'Nueva Contraseña (Opcional)' : 'Contraseña Inicial *'}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-bh-muted">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isEditing ? 'Dejar en blanco para conservar la actual' : 'Mínimo 4 caracteres'}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-bh-soft border border-bh-line text-xs font-medium text-bh-navy placeholder-bh-muted focus:bg-white focus:outline-none focus:ring-2 focus:ring-bh-blue focus:border-transparent transition-all"
              />
            </div>
          </div>

          {/* Active Status Switch */}
          <div className="p-3.5 rounded-2xl bg-bh-soft border border-bh-line flex items-center justify-between">
            <div>
              <span className="block text-xs font-bold text-bh-navy">Estado de la Cuenta</span>
              <span className="block text-[11px] text-bh-muted">
                {isActive ? 'Cuenta activa con acceso al sistema' : 'Acceso revocado (usuario suspendido)'}
              </span>
            </div>
            <button
              type="button"
              disabled={isSelf}
              onClick={() => setIsActive(!isActive)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                isActive ? 'bg-emerald-600' : 'bg-slate-300'
              } ${isSelf ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  isActive ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          {isSelf && (
            <p className="text-[10px] text-amber-600 -mt-2">Por seguridad, no puedes suspender tu propia cuenta activa.</p>
          )}

          {/* Actions */}
          <div className="pt-3 border-t border-bh-line flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2 rounded-full text-xs font-semibold text-bh-muted hover:text-bh-navy hover:bg-bh-soft transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2 rounded-full text-xs font-bold text-white bg-bh-blue hover:bg-[#0c6ea5] transition-all shadow-sm shadow-bh-blue/25 ios-press flex items-center gap-1.5"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <span>{isEditing ? 'Actualizar Usuario' : 'Registrar Usuario'}</span>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
