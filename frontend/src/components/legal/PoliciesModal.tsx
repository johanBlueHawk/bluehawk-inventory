import React, { useState } from 'react';
import { 
  X, 
  Shield, 
  Lock, 
  FileText, 
  CheckCircle2, 
  AlertTriangle, 
  Users, 
  Cpu, 
  Printer,
  KeyRound,
  Download,
  BookOpen,
  Server,
  FolderTree,
  Sparkles,
  Globe
} from 'lucide-react';

interface PoliciesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PoliciesModal: React.FC<PoliciesModalProps> = ({ isOpen, onClose }) => {
  const [activePolicyTab, setActivePolicyTab] = useState<'privacy' | 'security' | 'usage' | 'risks' | 'manuals'>('usage');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-bluehawk-navy/70 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl border border-bluehawk-line/60 overflow-hidden my-6 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-bluehawk-line/60 bg-bluehawk-soft/60 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-bluehawk-blue/10 flex items-center justify-center text-bluehawk-blue shadow-xs">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-bluehawk-navy text-base sm:text-lg">
                Marco Normativo y Políticas Corporativas
              </h3>
              <p className="text-xs text-bluehawk-muted font-medium">
                Blue Hawk Technologies — Control y Protección de Activos Tecnológicos
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-bluehawk-muted hover:text-bluehawk-navy hover:bg-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corporate Governance Pill Card */}
        <div className="px-6 py-2.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 text-[11px] shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-bluehawk-sky font-semibold">Responsable de Cumplimiento:</span>
            <span className="font-bold text-white bg-white/10 px-2 py-0.5 rounded-full">Johan Vasquez</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-bluehawk-sky font-semibold">Superiores / Dirección:</span>
            <span className="font-bold text-white bg-white/10 px-2 py-0.5 rounded-full">Wirton Baez & Danilo Baez</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-300">
            <span>Revisión:</span>
            <span className="font-bold text-emerald-400">Semestral (Cada 6 meses)</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-3 pb-2 border-b border-bluehawk-line/60 bg-white flex space-x-2 overflow-x-auto shrink-0">
          <button
            onClick={() => setActivePolicyTab('usage')}
            className={`inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activePolicyTab === 'usage'
                ? 'bg-bluehawk-navy text-white shadow-sm'
                : 'text-bluehawk-muted hover:text-bluehawk-navy hover:bg-bluehawk-soft'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>1. Custodia (15 Días)</span>
          </button>

          <button
            onClick={() => setActivePolicyTab('risks')}
            className={`inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activePolicyTab === 'risks'
                ? 'bg-bluehawk-navy text-white shadow-sm'
                : 'text-bluehawk-muted hover:text-bluehawk-navy hover:bg-bluehawk-soft'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>2. Matriz de Riesgos</span>
          </button>

          <button
            onClick={() => setActivePolicyTab('security')}
            className={`inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activePolicyTab === 'security'
                ? 'bg-bluehawk-navy text-white shadow-sm'
                : 'text-bluehawk-muted hover:text-bluehawk-navy hover:bg-bluehawk-soft'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>3. Seguridad RBAC</span>
          </button>

          <button
            onClick={() => setActivePolicyTab('privacy')}
            className={`inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activePolicyTab === 'privacy'
                ? 'bg-bluehawk-navy text-white shadow-sm'
                : 'text-bluehawk-muted hover:text-bluehawk-navy hover:bg-bluehawk-soft'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>4. Privacidad y Datos</span>
          </button>

          <button
            onClick={() => setActivePolicyTab('manuals')}
            className={`inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activePolicyTab === 'manuals'
                ? 'bg-bluehawk-navy text-white shadow-sm'
                : 'text-bluehawk-muted hover:text-bluehawk-navy hover:bg-bluehawk-soft'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>5. Manuales & POLITICS.md</span>
          </button>
        </div>

        {/* Policy Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs leading-relaxed text-bluehawk-ink">
          
          {/* TAB 1: PRIVACY */}
          {activePolicyTab === 'privacy' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="p-4 rounded-2xl bg-bluehawk-soft border border-bluehawk-sky/40">
                <h4 className="text-sm font-bold text-bluehawk-navy flex items-center gap-2">
                  <Lock className="w-4 h-4 text-bluehawk-blue" />
                  <span>Política de Privacidad y Protección de Datos de Infraestructura</span>
                </h4>
                <p className="text-[11px] text-bluehawk-muted mt-1">
                  Vigencia: Año Operativo 2026 en adelante | Clasificación: Confidencial Interno
                </p>
              </div>

              <section className="space-y-2">
                <h5 className="font-bold text-bluehawk-navy uppercase tracking-wider text-[11px]">
                  1.1. Objeto y Ámbito de Aplicación
                </h5>
                <p>
                  Esta política regula la recopilación, almacenamiento, visualización y administración de los datos de inventario del edificio **Blue Hawk**, abarcando componentes de red (UniFi, Cisco, Fortinet), servidores (Dell PowerEdge), telefonía VoIP (Grandstream), cámaras de videovigilancia, sistemas de energía ininterrumpida y estaciones de trabajo.
                </p>
              </section>

              <section className="space-y-2">
                <h5 className="font-bold text-bluehawk-navy uppercase tracking-wider text-[11px]">
                  1.2. Confidencialidad de la Información Técnica
                </h5>
                <p>
                  Los números de serie, direcciones MAC, esquemas de direccionamiento IP, ubicaciones de racks en salas de servidores y asignaciones de custodia son considerados **información técnica reservada** de Blue Hawk Technologies. Queda estrictamente prohibida su extracción no autorizada, captura masiva sin autorización de la Gerencia de IT o divulgación pública.
                </p>
              </section>

              <section className="space-y-2">
                <h5 className="font-bold text-bluehawk-navy uppercase tracking-wider text-[11px]">
                  1.3. Exportación y Resguardo de Datos
                </h5>
                <ul className="list-disc pl-5 space-y-1 text-bluehawk-ink">
                  <li>Las exportaciones en formato CSV están reservadas exclusivamente para auditorías internas, balances contables y control de garantías.</li>
                  <li>Los archivos descargados deben almacenarse en repositorios corporativos protegidos y nunca en memorias USB no cifradas ni computadoras personales.</li>
                  <li>Las copias de seguridad de la base de datos se conservan cifradas en el servidor interno bajo protocolo seguro.</li>
                </ul>
              </section>

              <section className="space-y-2 p-3.5 rounded-2xl bg-bluehawk-soft/60 border border-bluehawk-sky/30">
                <h5 className="font-bold text-bluehawk-navy uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-bluehawk-blue" />
                  <span>1.4. Transparencia y Divulgación de Inteligencia Artificial (IA)</span>
                </h5>
                <p>
                  Si la aplicación o cualquier módulo interactivo (escáner con cámara, asistente conversacional o chat de soporte) emplea modelos de IA o visión computacional, <strong>el sistema informará explícitamente al usuario mediante una insignia visible (*"Asistente IA"* o *"Generado por IA"*)</strong> para que siempre sepa que interactúa con un modelo automatizado y nunca con una persona real. Toda modificación crítica o alta en base de datos requiere <strong>confirmación humana obligatoria</strong> (*Human-in-the-loop*).
                </p>
              </section>

              <section className="space-y-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <h5 className="font-bold text-bluehawk-navy uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-bluehawk-navy" />
                  <span>1.5. Regulación y Seguridad de APIs Externas (Terceros)</span>
                </h5>
                <p>
                  Toda integración con APIs externas de otras compañías (públicas o privadas, de IA, OCR o mensajería) debe estar catalogada e informada. <strong>Queda estrictamente prohibido transmitir contraseñas, credenciales o datos técnicos confidenciales sin previa sanitización y aprobación formal de Johan Vasquez, Wirton Baez y Danilo Baez</strong>. El sistema debe operar con mecanismos de tolerancia a fallos (*fallback local offline*) para garantizar la continuidad del inventario ante caídas externas.
                </p>
              </section>
            </div>
          )}

          {/* TAB 2: SECURITY */}
          {activePolicyTab === 'security' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="p-4 rounded-2xl bg-bluehawk-soft border border-bluehawk-sky/40">
                <h4 className="text-sm font-bold text-bluehawk-navy flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-bluehawk-blue" />
                  <span>Política de Seguridad de la Información y Control de Acceso</span>
                </h4>
                <p className="text-[11px] text-bluehawk-muted mt-1">
                  Controles de Integridad, Autenticación y Auditoría Inmutable
                </p>
              </div>

              <section className="space-y-2">
                <h5 className="font-bold text-bluehawk-navy uppercase tracking-wider text-[11px]">
                  2.1. Control de Acceso Basado en Roles (RBAC)
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                  <div className="p-2.5 rounded-xl border border-bluehawk-line bg-white">
                    <span className="font-bold text-bluehawk-navy block">Administrador (Admin)</span>
                    <span className="text-[11px] text-bluehawk-muted">Gestión total, auditoría, bajas operativas, administración de usuarios y limpieza de datos demo.</span>
                  </div>
                  <div className="p-2.5 rounded-xl border border-bluehawk-line bg-white">
                    <span className="font-bold text-bluehawk-navy block">Encargado de Inventario</span>
                    <span className="text-[11px] text-bluehawk-muted">Supervisión, aprobación de bajas, validación de garantías y transferencias entre ubicaciones.</span>
                  </div>
                  <div className="p-2.5 rounded-xl border border-bluehawk-line bg-white">
                    <span className="font-bold text-bluehawk-navy block">Técnico de Campo</span>
                    <span className="text-[11px] text-bluehawk-muted">Alta rápida con escáner/OCR, edición de parámetros operativos y captura de fotografías.</span>
                  </div>
                  <div className="p-2.5 rounded-xl border border-bluehawk-line bg-white">
                    <span className="font-bold text-bluehawk-navy block">Consulta / Auditor</span>
                    <span className="text-[11px] text-bluehawk-muted">Solo lectura para revisiones contables, inventarios físicos y auditorías externas.</span>
                  </div>
                </div>
              </section>

              <section className="space-y-2">
                <h5 className="font-bold text-bluehawk-navy uppercase tracking-wider text-[11px]">
                  2.2. Inmutabilidad de la Auditoría (Traceability)
                </h5>
                <p>
                  Todo registro, edición de campo, cambio de estado o baja queda plasmado de forma permanente en la tabla de auditoría (`audit_logs`) con sello de tiempo UTC y nombre del colaborador responsable. Los registros de auditoría no pueden ser alterados ni suprimidos por ningún usuario.
                </p>
              </section>

              <section className="space-y-2">
                <h5 className="font-bold text-bluehawk-navy uppercase tracking-wider text-[11px]">
                  2.3. Protección Física de Etiquetas QR
                </h5>
                <p>
                  Las etiquetas adhesivas generadas por el sistema (`BH-YYYY-XXXX`) son intransferibles. Queda estrictamente prohibido remover, intercambiar o alterar el código QR o serial físico colocado en el chasis de cualquier equipo del edificio.
                </p>
              </section>
            </div>
          )}

          {/* TAB 1: USAGE & CUSTODY (15 DAYS & CLEANLINESS) */}
          {activePolicyTab === 'usage' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="p-4 rounded-2xl bg-bluehawk-soft border border-bluehawk-sky/40">
                <h4 className="text-sm font-bold text-bluehawk-navy flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-bluehawk-blue" />
                  <span>Política de Uso Aceptable, Custodia y Control de Activos</span>
                </h4>
                <p className="text-[11px] text-bluehawk-muted mt-1">
                  Responsable de Cumplimiento: <strong>Johan Vasquez</strong> | Superiores: <strong>Wirton Baez & Danilo Baez</strong> | Revisión: Semestral
                </p>
              </div>

              {/* 15 Days & Cleanliness Rule Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
                  <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Regla Estricta de Préstamo (15 Días)</span>
                  </div>
                  <p className="text-[11px] text-amber-800 mt-1.5 leading-relaxed">
                    Ningún colaborador o técnico puede retener equipos portátiles, consolas/juegos, herramientas de fibra/red o hardware de laboratorio por <strong>más de 15 días continuos</strong>. Al término del día 15, debe ser devuelto físicamente a Johan Vasquez para reingreso o renovación autorizada por Wirton o Danilo Baez.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Cuidado e Higiene del Hardware</span>
                  </div>
                  <p className="text-[11px] text-emerald-800 mt-1.5 leading-relaxed">
                    Queda estrictamente prohibido ensuciar, manchar con comida o líquidos, rayar o exponer a polvo excesivo los activos de la empresa. Todo equipo debe devolverse en perfecto estado estético y de limpieza.
                  </p>
                </div>
              </div>

              <section className="space-y-2">
                <h5 className="font-bold text-bluehawk-navy uppercase tracking-wider text-[11px]">
                  1.1. Asignación Nominal Obligatoria ("Asignado A")
                </h5>
                <p>
                  Todo activo entregado a un colaborador debe estar registrado de forma explícita en el campo <strong>"Asignado A"</strong>. El custodio asume la responsabilidad física y patrimonial del bien hasta su devolución formal.
                </p>
              </section>

              <section className="space-y-2">
                <h5 className="font-bold text-bluehawk-navy uppercase tracking-wider text-[11px]">
                  1.2. Reporte Inmediato de Incidentes (Máximo 24 Horas)
                </h5>
                <p>
                  Cualquier caída, derrame accidental, falla de funcionamiento o pérdida física debe ser asentada en el sistema dentro de un plazo perentorio de <strong>24 horas hábiles</strong>, actualizando el estado a <em>"En reparación"</em>, <em>"Dañado"</em> o <em>"Perdido"</em> y notificando a Johan Vasquez.
                </p>
              </section>

              <section className="space-y-2">
                <h5 className="font-bold text-bluehawk-navy uppercase tracking-wider text-[11px]">
                  1.3. Retiro Seguro y Desecho de Hardware
                </h5>
                <p>
                  Ningún equipo puede ser desechado o donado informalmente. Toda baja exige autorización de la Dirección (Johan Vasquez, Wirton Baez o Danilo Baez) y el borrado seguro o destrucción física de discos para salvaguardar información corporativa.
                </p>
              </section>
            </div>
          )}

          {/* TAB 2: CORPORATE RISK MATRIX */}
          {activePolicyTab === 'risks' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="p-4 rounded-2xl bg-bluehawk-soft border border-bluehawk-sky/40">
                <h4 className="text-sm font-bold text-bluehawk-navy flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-bluehawk-blue" />
                  <span>Matriz Integral de Riesgos Tecnológicos y Operativos</span>
                </h4>
                <p className="text-[11px] text-bluehawk-muted mt-1">
                  Monitoreo de Infraestructura Dell, Base de Datos, Aplicación y Custodia de Activos
                </p>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-bluehawk-line">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-slate-900 text-white font-bold">
                      <th className="p-2.5">Área / Activo</th>
                      <th className="p-2.5">Riesgo Identificado</th>
                      <th className="p-2.5">Nivel</th>
                      <th className="p-2.5">Medida de Mitigación y Control</th>
                      <th className="p-2.5">Responsable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-bluehawk-line bg-white">
                    <tr className="hover:bg-bluehawk-soft/50">
                      <td className="p-2.5 font-bold text-bluehawk-navy">Servidor Dell (Físico)</td>
                      <td className="p-2.5 text-bluehawk-ink">Falla en disco PCIe de arranque, placa o VMware ESXi.</td>
                      <td className="p-2.5"><span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold text-[10px]">Alto</span></td>
                      <td className="p-2.5 text-bluehawk-muted">Redundancia RAID, climatización en rack, UPS de respaldo y snapshots de VM.</td>
                      <td className="p-2.5 font-semibold text-bluehawk-navy">Johan / Wirton</td>
                    </tr>
                    <tr className="hover:bg-bluehawk-soft/50">
                      <td className="p-2.5 font-bold text-bluehawk-navy">Base de Datos</td>
                      <td className="p-2.5 text-bluehawk-ink">Corrupción de datos, borrado o falla de volumen PostgreSQL/SQLite.</td>
                      <td className="p-2.5"><span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold text-[10px]">Alto</span></td>
                      <td className="p-2.5 text-bluehawk-muted">Respaldos diarios automáticos con <code className="bg-slate-100 px-1 rounded">pg_dump</code> cifrados fuera de sitio.</td>
                      <td className="p-2.5 font-semibold text-bluehawk-navy">Johan Vasquez</td>
                    </tr>
                    <tr className="hover:bg-bluehawk-soft/50">
                      <td className="p-2.5 font-bold text-bluehawk-navy">Aplicación Web</td>
                      <td className="p-2.5 text-bluehawk-ink">Acceso no autorizado, robo de sesión o alteración de datos.</td>
                      <td className="p-2.5"><span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-bold text-[10px]">Medio</span></td>
                      <td className="p-2.5 text-bluehawk-muted">Tokens JWT Bearer obligatorios, contraseñas en bcrypt y auditoría inmutable.</td>
                      <td className="p-2.5 font-semibold text-bluehawk-navy">Johan Vasquez</td>
                    </tr>
                    <tr className="hover:bg-bluehawk-soft/50">
                      <td className="p-2.5 font-bold text-bluehawk-navy">Activos Físicos</td>
                      <td className="p-2.5 text-bluehawk-ink">Extravío, sustracción o robo de componentes de telecomunicaciones.</td>
                      <td className="p-2.5"><span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold text-[10px]">Alto</span></td>
                      <td className="p-2.5 text-bluehawk-muted">Etiquetas QR térmicas obligatorias, asignación nominal e inventario físico semestral.</td>
                      <td className="p-2.5 font-semibold text-bluehawk-navy">Johan / Danilo</td>
                    </tr>
                    <tr className="hover:bg-bluehawk-soft/50">
                      <td className="p-2.5 font-bold text-bluehawk-navy">Custodia Temporal</td>
                      <td className="p-2.5 text-bluehawk-ink">Retención de equipos por más de 15 días continuos.</td>
                      <td className="p-2.5"><span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-bold text-[10px]">Medio</span></td>
                      <td className="p-2.5 text-bluehawk-muted">Bloqueo de nuevas solicitudes, verificación física al día 15 y reporte a Dirección.</td>
                      <td className="p-2.5 font-semibold text-bluehawk-navy">Johan / Wirton</td>
                    </tr>
                    <tr className="hover:bg-bluehawk-soft/50">
                      <td className="p-2.5 font-bold text-bluehawk-navy">Hardware y Estética</td>
                      <td className="p-2.5 text-bluehawk-ink">Suciedad, manchas, derrame de líquidos o maltrato de consolas y laptops.</td>
                      <td className="p-2.5"><span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-bold text-[10px]">Medio</span></td>
                      <td className="p-2.5 text-bluehawk-muted">Inspección de entrega limpia y cargos por negligencia al custodio.</td>
                      <td className="p-2.5 font-semibold text-bluehawk-navy">Johan Vasquez</td>
                    </tr>
                    <tr className="hover:bg-bluehawk-soft/50">
                      <td className="p-2.5 font-bold text-bluehawk-navy">Inteligencia Artificial</td>
                      <td className="p-2.5 text-bluehawk-ink">Alucinación, falta de transparencia o confusión de usuario creyendo hablar con un humano.</td>
                      <td className="p-2.5"><span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-bold text-[10px]">Medio</span></td>
                      <td className="p-2.5 text-bluehawk-muted">Insignia obligatoria ("Asistente IA") y confirmación humana previa antes de guardar.</td>
                      <td className="p-2.5 font-semibold text-bluehawk-navy">Johan Vasquez</td>
                    </tr>
                    <tr className="hover:bg-bluehawk-soft/50">
                      <td className="p-2.5 font-bold text-bluehawk-navy">APIs de Terceros</td>
                      <td className="p-2.5 text-bluehawk-ink">Fuga de credenciales corporativas o caída total por dependencia de servicios externos.</td>
                      <td className="p-2.5"><span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold text-[10px]">Alto</span></td>
                      <td className="p-2.5 text-bluehawk-muted">Sanitización previa de datos, API keys protegidas en VM Dell y fallback local offline.</td>
                      <td className="p-2.5 font-semibold text-bluehawk-navy">Johan / Wirton</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: MANUALS & TECHNICAL HANDOFF */}
          {activePolicyTab === 'manuals' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="p-4 rounded-2xl bg-bluehawk-soft border border-bluehawk-sky/40">
                <h4 className="text-sm font-bold text-bluehawk-navy flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-bluehawk-blue" />
                  <span>Documentación Técnica y Guía de Continuidad Operativa</span>
                </h4>
                <p className="text-[11px] text-bluehawk-muted mt-1">
                  Archivos Markdown maestros disponibles en el repositorio para soporte, auditoría y relevo de personal
                </p>
              </div>

              {/* Master Manuals Cards */}
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl border border-bluehawk-line/80 bg-white hover:border-bluehawk-blue/40 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-bluehawk-blue shrink-0" />
                      <span className="font-bold text-bluehawk-navy text-xs">MANUAL_DE_OPERACION.md</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-bluehawk-soft text-bluehawk-navy border border-bluehawk-line">
                      Usuarios & Técnicos
                    </span>
                  </div>
                  <p className="text-[11px] text-bluehawk-muted mt-1.5 leading-relaxed">
                    Guía completa para el uso del escáner con IA, reconocimiento óptico (OCR) con cámara de smartphone, confirmación humana y modo automático de registro, impresión de etiquetas adhesivas QR (estándar 50x25mm y racks), filtros por ubicación y autorizaciones de retiro.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl border border-bluehawk-line/80 bg-white hover:border-bluehawk-blue/40 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Server className="w-4 h-4 text-bluehawk-blue shrink-0" />
                      <span className="font-bold text-bluehawk-navy text-xs">MANUAL_TECNICO_Y_MANTENIMIENTO.md</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      IT / SysAdmin / DevOps
                    </span>
                  </div>
                  <p className="text-[11px] text-bluehawk-muted mt-1.5 leading-relaxed">
                    Arquitectura desacoplada (FastAPI + React 18 + PostgreSQL), despliegue en máquina virtual de Servidor Dell (VMware ESXi / Proxmox) mediante Docker Compose, scripts de respaldos automáticos con cron, consumo ligero (&lt;150 MB RAM en reposo) y extensión del asistente IA en <code className="bg-slate-100 px-1 py-0.5 rounded text-bluehawk-ink">ai_assist.py</code>.
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-bluehawk-soft/40 border-t border-bluehawk-line/60 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-bluehawk-muted font-medium">
            Documento de cumplimiento normativo interno — Blue Hawk Technologies 2026
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-1.5 rounded-full text-xs font-bold text-white bg-bluehawk-navy hover:bg-bluehawk-deep transition-colors"
          >
            Entendido y Aceptar
          </button>
        </div>

      </div>
    </div>
  );
};
