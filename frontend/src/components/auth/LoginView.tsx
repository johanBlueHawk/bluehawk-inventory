import React, { useState } from 'react';
import { 
  Lock, 
  User as UserIcon, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  Loader2, 
  AlertCircle, 
  FileText,
  KeyRound,
  ArrowRight,
  Shield
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface LoginViewProps {
  onOpenPolicies?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onOpenPolicies }) => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showQuickAccounts, setShowQuickAccounts] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Por favor ingresa tu usuario y contraseña.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      await login(username.trim().toLowerCase(), password);
    } catch (err: any) {
      setError(err.message || 'Credenciales incorrectas o cuenta inactiva.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickFill = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#121c2e] via-[#1b2a43] to-[#14233a] flex flex-col justify-between items-center p-4 sm:p-6 relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-bh-blue/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-bh-sky/20 rounded-full blur-3xl pointer-events-none" />
      
      {/* Top micro badge */}
      <div className="w-full max-w-md pt-4 flex items-center justify-between text-xs text-bh-sky/80 z-10">
        <div className="flex items-center gap-1.5 font-medium">
          <ShieldCheck className="w-4 h-4 text-bh-sky" />
          <span>Servidor Corporativo Seguro</span>
        </div>
        <span className="text-[11px] bg-white/10 px-2.5 py-0.5 rounded-full text-slate-300">
          v1.0.0 (2026)
        </span>
      </div>

      {/* Main Login Card */}
      <div className="w-full max-w-md my-auto z-10">
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-6 sm:p-9 shadow-2xl border border-white/20 animate-in fade-in zoom-in-95 duration-200">
          
          {/* Logo & Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-bh-soft shadow-inner mb-3 p-2 border border-bh-line">
              <img 
                src="/bluehawk-logo.png" 
                alt="Blue Hawk Technologies Logo" 
                className="w-full h-full object-contain drop-shadow-xs"
              />
            </div>
            <h1 className="text-2xl font-black text-bh-navy tracking-tight">
              BlueHawk Inventory
            </h1>
            <p className="text-xs text-bh-muted font-medium mt-1">
              Control y Gestión de Activos Tecnológicos
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-5 p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-rose-700 text-xs animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <div className="flex-1 font-medium leading-relaxed">{error}</div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Username Input */}
            <div>
              <label className="block text-xs font-bold text-bh-navy uppercase tracking-wider mb-1.5">
                Usuario
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-bh-muted">
                  <UserIcon className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ej. admin o tecnico"
                  disabled={isLoading}
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-bh-soft border border-bh-line text-xs font-medium text-bh-navy placeholder-bh-muted focus:bg-white focus:outline-none focus:ring-2 focus:ring-bh-blue focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-bh-navy uppercase tracking-wider">
                  Contraseña
                </label>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-bh-muted">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  disabled={isLoading}
                  className="w-full pl-10 pr-11 py-3 rounded-2xl bg-bh-soft border border-bh-line text-xs font-medium text-bh-navy placeholder-bh-muted focus:bg-white focus:outline-none focus:ring-2 focus:ring-bh-blue focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-bh-muted hover:text-bh-navy transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 mt-2 rounded-2xl text-xs sm:text-sm font-bold text-white bg-bh-blue hover:bg-[#0c6ea5] transition-all shadow-md shadow-bh-blue/30 ios-press flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verificando credenciales...</span>
                </>
              ) : (
                <>
                  <span>Iniciar Sesión</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Access Accounts Helper for Deployment */}
          {/* @ts-ignore */}
          {import.meta.env.DEV && (
            <div className="mt-5 pt-4 border-t border-bh-line/60">
              <button
                type="button"
                onClick={() => setShowQuickAccounts(!showQuickAccounts)}
                className="w-full flex items-center justify-between text-[11px] font-semibold text-bh-muted hover:text-bh-navy transition-colors py-1"
              >
                <div className="flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-bh-blue" />
                  <span>Cuentas por defecto del servidor</span>
                </div>
                <span className="text-[10px] text-bh-blue font-bold">
                  {showQuickAccounts ? 'Ocultar' : 'Ver cuentas'}
                </span>
              </button>

              {showQuickAccounts && (
                <div className="mt-2.5 p-3 rounded-2xl bg-bh-soft/80 border border-bh-line space-y-1.5 animate-in fade-in duration-150">
                  <p className="text-[10px] text-bh-muted font-medium mb-1">
                    Selecciona una cuenta para rellenar automáticamente:
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleQuickFill('admin', 'admin123')}
                      className="p-2 rounded-xl bg-white border border-bh-line hover:border-bh-blue text-left transition-all"
                    >
                      <span className="block font-bold text-[11px] text-bh-navy">admin</span>
                      <span className="block text-[9.5px] text-bh-muted">Johan (Admin)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickFill('wirton', 'wirton123')}
                      className="p-2 rounded-xl bg-white border border-bh-line hover:border-bh-blue text-left transition-all"
                    >
                      <span className="block font-bold text-[11px] text-bh-navy">wirton</span>
                      <span className="block text-[9.5px] text-bh-muted">Wirton (Admin)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickFill('danilo', 'danilo123')}
                      className="p-2 rounded-xl bg-white border border-bh-line hover:border-bh-blue text-left transition-all"
                    >
                      <span className="block font-bold text-[11px] text-bh-navy">danilo</span>
                      <span className="block text-[9.5px] text-bh-muted">Danilo (Admin)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickFill('tecnico', 'tecnico123')}
                      className="p-2 rounded-xl bg-white border border-bh-line hover:border-bh-blue text-left transition-all"
                    >
                      <span className="block font-bold text-[11px] text-bh-navy">tecnico</span>
                      <span className="block text-[9.5px] text-bh-muted">Técnico Campo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickFill('encargado', 'encargado123')}
                      className="p-2 rounded-xl bg-white border border-bh-line hover:border-bh-blue text-left transition-all"
                    >
                      <span className="block font-bold text-[11px] text-bh-navy">encargado</span>
                      <span className="block text-[9.5px] text-bh-muted">Encargado Inv.</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickFill('consulta', 'consulta123')}
                      className="p-2 rounded-xl bg-white border border-bh-line hover:border-bh-blue text-left transition-all"
                    >
                      <span className="block font-bold text-[11px] text-bh-navy">consulta</span>
                      <span className="block text-[9.5px] text-bh-muted">Auditor Consulta</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>
      </div>

      {/* Footer Navigation */}
      <div className="w-full max-w-md pb-4 pt-2 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-400 gap-2 z-10">
        <span>© 2026 Blue Hawk Technologies</span>
        {onOpenPolicies && (
          <button
            type="button"
            onClick={onOpenPolicies}
            className="inline-flex items-center gap-1 text-bh-sky hover:underline transition-colors"
          >
            <FileText className="w-3 h-3" />
            <span>Políticas y Seguridad</span>
          </button>
        )}
      </div>

    </div>
  );
};
