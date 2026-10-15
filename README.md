# BlueHawk Inventory — Sistema de Control de Activos Tecnológicos

[![Python](https://img.shields.io/badge/Python-3.11%20%7C%203.14-blue.svg)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688.svg)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.3-61dafb.svg)](https://reactjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178c6.svg)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38b2ac.svg)](https://tailwindcss.com)
[![Docker](https://img.shields.io/badge/Docker-PostgreSQL%2016-2496ed.svg)](https://docker.com)
[![Apple HIG](https://img.shields.io/badge/Design-Apple%20HIG-black.svg)](APPLE_DESIGN.md)
[![Security Audited](https://img.shields.io/badge/Security-OWASP%20Hardened-green.svg)](SECURITY.md)

**BlueHawk Inventory** es una plataforma web corporativa de alta precisión diseñada para la gestión, auditoría, etiquetado QR adhesivo y trazabilidad inmutable del equipamiento tecnológico dentro del edificio de **Blue Hawk Technologies**.

Construida bajo los estándares estéticos de **Apple Human Interface Guidelines (HIG)**, optimizada para responder en menos de 5 ms y totalmente utilizable desde laptops y teléfonos inteligentes sin requerir apps nativas separadas.

---

## 🏛️ Gobernanza Corporativa y Cadena de Mando

De conformidad con las normas institucionales de Blue Hawk Technologies, el gobierno del sistema y la custodia de los activos se rigen por la siguiente jerarquía:

| Cargo / Función | Responsable Nominal | Rol en el Sistema | Atribuciones Operativas |
| :--- | :--- | :--- | :--- |
| **Oficial de Seguridad y Cumplimiento de Políticas** | **Johan Vasquez** | Jefe de Operaciones IT / Administrador | Auditoría de inventario, seguridad de servidor, revisión semestral obligatoria y control de préstamos temporales. |
| **Dirección General / Alta Gerencia** | **Wirton Baez** | Director General / Admin | Aprobación de presupuestos, excepciones de préstamo y directivas institucionales. |
| **Dirección General / Alta Gerencia** | **Danilo Baez** | Director General / Admin | Aprobación de presupuestos, excepciones de préstamo y directivas institucionales. |
| **Responsables de Activo en Custodia** | *Colaboradores Asignados* | Técnico / Encargado | Custodia nominal registrada en *"Asignado A"*, cuidado físico y devolución en un plazo máximo de 15 días. |

---

## 📚 Índice Maestro de Documentación del Proyecto

El repositorio cuenta con documentación exhaustiva para todas las áreas técnicas, operativas y de cumplimiento:

| Documento | Audiencia / Ámbito | Contenido Principal |
| :--- | :--- | :--- |
| **[`GUIA_EJECUTIVA_PARA_LA_DIRECCION.md`](GUIA_EJECUTIVA_PARA_LA_DIRECCION.md)** | **Dirección General (Wirton y Danilo Baez)** | **Dossier Ejecutivo: Propósito de la plataforma, cómo usarla paso a paso, credenciales de directores, exportación a Excel y políticas.** |
| **[`POLITICS.md`](POLITICS.md)** | Corporativo Obligatorio | Regla de 15 días de préstamo, higiene de hardware, matriz de riesgos Dell PowerEdge (R-01 a R-09), transparencia de IA y regulación de APIs externas. |
| **[`SECURITY.md`](SECURITY.md)** | Ciberseguridad Blue Hawk | Políticas de autenticación JWT dual, bloqueo por fuerza bruta, blindaje OWASP Top 10, cookies `__Host-`, seguridad de red y trazabilidad inmutable. |
| **[`SECURITY_GENERAL.md`](SECURITY_GENERAL.md)** | **Universal / Proyectos Personales** | Plantilla portable para proyectos de Johan Vasquez con Términos de Uso, Política de Privacidad, OWASP, MFA y cookies seguras. |
| **[`APPLE_DESIGN.md`](APPLE_DESIGN.md)** | Diseño Blue Hawk Inventory | Especificación de diseño Apple HIG, squircle radii (54/22/12px), tracking negativo, recetas TypeScript, SEO y rendimiento. |
| **[`DESIGN_GENERAL.md`](DESIGN_GENERAL.md)** | **Universal / Proyectos Personales** | Guía de diseño Apple HIG portable con recetas React/Framer Motion, uFuzzy (<5ms), SEO Schema.org y arquitectura zero-lag. |
| **[`CONTEXT.md`](CONTEXT.md)** | Arquitectura y Contexto | Resumen ejecutivo, diagramas de arquitectura, modelos de base de datos, relaciones ORM y políticas corporativas. |
| **[`MANUAL_DE_OPERACION.md`](MANUAL_DE_OPERACION.md)** | Técnicos y Operadores | Guía de uso en campo: escaneo QR con cámara, asistente IA/OCR, impresión térmica 50x25mm y bajas operativas. |
| **[`MANUAL_TECNICO_Y_MANTENIMIENTO.md`](MANUAL_TECNICO_Y_MANTENIMIENTO.md)** | SysAdmins / DevOps | Despliegue en servidor Dell (VMware ESXi), respaldo con `pg_dump`, variables de entorno, APIs y solución de fallas. |
| **[`GEMINI.md`](GEMINI.md)** | Agentes de IA / Antigravity | Normas corporativas de obligado cumplimiento para asistentes automatizados de código. |

---

## 🚀 Puesta en Marcha Rápida

### Escaneo de etiquetas con OpenAI Vision

El escáner combina el QR o código de barras con una captura de la etiqueta completa. La API de OpenAI se llama desde el backend y devuelve marca, modelo exacto, serie y MAC. Las fotos también pueden analizarse desde el formulario de registro. Un código que solo contiene una URL, EAN/UPC o identificador no permite conocer por sí solo el modelo: fotografía su etiqueta del fabricante.

Configura `OPENAI_API_KEY` en el `.env` de la raíz del proyecto. El modelo predeterminado es `gpt-4.1-mini`; puede cambiarse con `OPENAI_VISION_MODEL`. La clave debe permanecer en el backend. Docker Compose recibe estas variables automáticamente. Para aplicar el cambio en una instalación existente:

```bash
docker compose up -d --build backend frontend
```

Activa **Modo Registro Automático** y selecciona la ubicación antes de escanear. Solo se registra automáticamente cuando Vision devuelve una confianza estimada de al menos 90%, un modelo y serie/MAC legibles en la etiqueta, una categoría válida y ningún duplicado o ambigüedad. Los demás resultados se muestran para revisión. La confianza es una estimación del modelo, no una garantía de precisión.

Si OpenAI falla o no tiene cuota, el registro automático se bloquea y se muestra el motivo. El formulario de equipos conserva Tesseract como alternativa local. Revisa el saldo y los límites del proyecto en OpenAI Platform, y sustituye las claves cuando caduquen.

Comprobación en un dispositivo: escanea un equipo existente para abrir su ficha, luego una etiqueta de equipo nuevo con modelo y serie visibles. Verifica también una foto borrosa y un serial existente: deben requerir revisión y bloquear duplicados. En móvil, la cámara requiere HTTPS o localhost y permiso de acceso.

### Opción A: Despliegue en Servidor de Producción (Docker Compose)
Ideal para despliegue en servidor **Dell PowerEdge** (VMware ESXi / Ubuntu Server):

1. Configurar las variables de entorno en el archivo `.env`:
   ```bash
   cp .env.example .env
   # Editar .env con contraseñas y SECRET_KEY seguras de producción
   ```
2. Iniciar los contenedores orquestados (PostgreSQL 16, FastAPI Backend, Frontend Nginx):
   ```bash
   docker compose up -d --build
   ```
3. Verificar el estado del despliegue:
   - **Frontend Web**: `http://<IP_DEL_SERVIDOR>` (Puerto 80 / 443)
   - **API Backend & Swagger**: `http://<IP_DEL_SERVIDOR>:8000/docs` (Puerto 8000)
   - **Base de Datos PostgreSQL**: Puerto 5432 interno (protegido en la red Docker)

---

### Opción B: Ejecución Local en Desarrollo

#### 1. Backend (Python + FastAPI)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python -m app.db.seed_demo
uvicorn app.main:app --reload --port 8000
```

#### 2. Frontend (React + Vite + Tailwind)
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
Acceso en el navegador: `http://localhost:3000` (o `http://<TU_IP_LOCAL>:3000` en la red local).

#### 3. Ejecución de Pruebas Automatizadas
```powershell
cd backend
.\venv\Scripts\python.exe -m pytest -v
```
*(17 pruebas unitarias de autenticación, CRUD, duplicados, CSV y seguridad verificadas).*

---

## 🔐 Blindaje de Seguridad Implementado

- **Cero Bypass desde DevTools**: Todas las mutaciones y lecturas de datos son validadas criptográficamente en el backend mediante tokens JWT Bearer (`401 Unauthorized` / `403 Forbidden`).
- **Autenticación Obligatoria en Lecturas**: Todo endpoint de inventario, estadísticas y exportación CSV requiere sesión autenticada.
- **Encabezados HTTP Defensivos**:
  - `Strict-Transport-Security` (HSTS de 2 años en producción).
  - `X-Frame-Options: DENY` (anti-clickjacking).
  - `X-Content-Type-Options: nosniff` (anti-MIME-sniffing).
  - `Referrer-Policy: strict-origin-when-cross-origin`.
  - `Permissions-Policy: camera=(self)` (restringe cámara al dominio propio).
- **CORS Estricto**: Restringido exclusivamente a los orígenes autorizados en `settings.BACKEND_CORS_ORIGINS` (cero comodín `*` con credenciales).
- **Comparación en Tiempo Constante**: Hashes de contraseña verificados con `hmac.compare_digest` para neutralizar *timing attacks*.
- **Trazabilidad Inmutable**: Tabla `audit_logs` con preservación permanente (`passive_deletes=True`) ante bajas de equipos.
- **Transparencia de IA**: Distintivos visibles (*"Asistente IA"*), nivel de certidumbre en porcentaje y confirmación humana obligatoria antes de persistir en base de datos.
- **Página 404 Personalizada**: Interfaz neutra bajo diseño Apple HIG sin filtración de stack traces ni rutas del sistema.

---

## 👥 Cuentas de Acceso y Roles

El sistema cuenta con 4 niveles de acceso basados en RBAC:

| Rol | Usuario | Propósito Operativo |
| :--- | :--- | :--- |
| **Administrador** | `admin` | Jefatura de IT (Johan Vasquez, Wirton Baez, Danilo Baez). Control total y bajas. |
| **Encargado** | `encargado` | Supervisores de almacén y compras. Autorización de transferencias y retiros. |
| **Técnico** | `tecnico` | Personal de campo. Alta con cámara/OCR, actualización física y fotos. |
| **Consulta** | `consulta` | Auditores, contabilidad y gerencia. Solo lectura y exportación. |

---

## 📋 Reglas Críticas de Inventario

1. **Límite de Préstamo Temporal**: Ningún colaborador puede retener un equipo en préstamo temporal por más de **quince (15) días continuos**.
2. **Cuidado Físico Obligatorio**: Prohibido ensuciar, derramar comida/líquidos o maltratar activos de la compañía.
3. **Etiquetado QR**: Todo equipo debe llevar adherida su etiqueta adhesiva `BH-YYYY-XXXX` generada e impresa desde el sistema.
4. **Respaldo Semestral**: Auditoría física e inspección de políticas cada seis (6) meses encabezada por Johan Vasquez.
