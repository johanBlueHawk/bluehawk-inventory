# Conexión de BlueHawk Ops con BlueHawk Inventory

Información comprobada en el servidor el 8 de octubre de 2026. Inventory tiene API REST y está accesible por HTTPS. La integración puede consultar activos desde el backend de Ops sin acceder directamente a PostgreSQL.

## Configuración en BlueHawk Ops

```dotenv
INVENTORY_API_URL=https://inventory.bluehawktech.com/api/v1
INVENTORY_USERNAME=USUARIO_DE_INVENTORY
INVENTORY_PASSWORD=CONTRASENA_DE_ESE_USUARIO
```

La cuenta dedicada `bluehawk_ops` ya está creada en producción con rol **Consulta** (`consulta`). Las credenciales están configuradas en el archivo privado `BHOps/backend/.env`, excluido de Git. No uses la contraseña SSH para autenticar esta API.

Se comprobó el login y la lectura de los **28 activos** mediante el conector real de Ops el 8 de octubre de 2026. El conector renueva el token y pagina los resultados. También mapea los estados de Inventory, incluidos retirados, desechados, dañados y perdidos. Reinicia el backend de Ops para cargar esta configuración si ya estaba ejecutándose.

La comprobación fue de lectura: aún no se importaron activos a la base de Ops. Para importarlos, selecciona la sede correspondiente y usa su sincronización de Inventory (`POST /sites/{site_id}/inventory/sync` en la API de Ops).

## Autenticación

Envía `POST https://inventory.bluehawktech.com/api/v1/auth/login`, con `Content-Type: application/json`:

```json
{"username": "USUARIO_DE_INVENTORY", "password": "CONTRASENA_DE_ESE_USUARIO"}
```

La respuesta contiene `access_token`, `token_type` (`bearer`) y `user`. En las consultas siguientes, envía:

```http
Authorization: Bearer <access_token>
```

La duración configurada en producción es **480 minutos (8 horas)**. Ops debe obtener otro token mediante login cuando expire; actualmente no hay un endpoint de refresh token. Si guarda el token en memoria entre sincronizaciones, puede repetir el login y reintentar una vez cuando una consulta devuelva 401.

## Endpoints

Las rutas siguientes son relativas a `INVENTORY_API_URL`:

| Método | Ruta | Uso |
|---|---|---|
| GET | `/health` | Salud del servicio; no requiere token |
| POST | `/auth/login` | Obtener token con usuario y contraseña |
| GET | `/auth/me` | Comprobar usuario del token |
| GET | `/assets/` | Listar y filtrar activos |
| GET | `/assets/{asset_id}` | Detalle por ID |
| GET | `/assets/code/{internal_code}` | Detalle por código interno |
| GET | `/assets/check-serial/{serial_number}` | Consultar si existe un serial |
| GET | `/categories/` | Categorías |
| GET | `/locations/` | Ubicaciones |

Las rutas de lectura de activos, categorías y ubicaciones requieren el token. Codifica los parámetros de ruta que contengan caracteres especiales.

## Listado, paginación y filtros

```http
GET /assets/?limit=500&skip=0
GET /assets/?limit=500&skip=500
GET /assets/?query=Cisco&status=Activo&category_id=1&location_id=1
```

La respuesta es un **array JSON de activos**, sin un envoltorio `items`, `data` o `total`. `limit` permite valores entre 1 y 500; `skip` empieza en 0. Continúa consultando mientras la página tenga el tamaño solicitado. El listado no incluye un cursor de snapshot; si necesitas consistencia durante cambios concurrentes, evita sincronizaciones simultáneas y deduplica por `id`.

Filtros disponibles: `query`, `category_id`, `location_id`, `status`, `sort_by`. Para una sincronización inicial puede usarse `sort_by=date_asc`. No existe actualmente un filtro `updated_since` ni un endpoint de cambios incrementales.

## Campos de cada activo

| Campo | Uso en Ops |
|---|---|
| `id` | Identificador de Inventory para sincronizar el mismo activo |
| `internal_code` | Código visible, por ejemplo `BH-2026-0001` |
| `name` | Nombre del equipo |
| `brand`, `model` | Marca y modelo; pueden ser null |
| `serial_number`, `mac_address` | Identificadores del fabricante; pueden ser null |
| `status` | Estado del activo |
| `category_id`, `category` | ID y objeto de categoría; `category.name` contiene su nombre |
| `location_id`, `location` | ID y objeto de ubicación; `location.full_path` contiene la ubicación completa |
| `assigned_to` | Persona asignada; puede ser null |
| `created_at`, `updated_at` | Fechas del registro |
| `photos` | Lista de fotos; `file_path` puede ser relativo al dominio de Inventory |
| `audit_logs` | Historial de cambios |

También se devuelven `description`, `loan_start_date`, `loan_due_date`, `purchase_date`, `warranty_expiry`, `supplier`, `notes` y `created_by_id`. Conserva valores null en los campos opcionales y adapta los nombres al modelo que utilice Ops.

## Ejemplo para adaptar fetch_assets()

Este ejemplo consulta la API real desde el backend y devuelve sus objetos JSON. El adaptador de Ops debe transformar esos objetos al esquema que actualmente usa su conector.

```python
import os
import httpx


def fetch_assets():
    base = os.environ["INVENTORY_API_URL"].rstrip("/")
    with httpx.Client(timeout=30.0) as client:
        login = client.post(
            f"{base}/auth/login",
            json={
                "username": os.environ["INVENTORY_USERNAME"],
                "password": os.environ["INVENTORY_PASSWORD"],
            },
        )
        login.raise_for_status()
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
        assets = []
        skip = 0
        limit = 500
        while True:
            response = client.get(
                f"{base}/assets/",
                headers=headers,
                params={"skip": skip, "limit": limit, "sort_by": "date_asc"},
            )
            response.raise_for_status()
            page = response.json()
            assets.extend(page)
            if len(page) < limit:
                return assets
            skip += limit
```

No imprimas tokens ni contraseñas en los logs. Distingue los errores de conexión o autenticación de un inventario vacío: un error HTTP no debe sustituir los datos de Ops por una lista vacía ni por los activos de prueba.

## Comprobaciones realizadas

- Inventory: HTTPS 200 y `/api/v1/health` devuelve `status: healthy`.
- `/api/v1/assets/` devuelve 401 al consultarlo sin token, como corresponde.
- En el despliegue se conservaron 28 activos y 6 usuarios; el listado fijo de 36 elementos en Ops no representa necesariamente el inventario actual.
- No se ha autenticado ni probado este ejemplo con una cuenta de integración de Ops, porque todavía faltan esas credenciales.

Realiza las consultas desde el backend de Ops. Con ese flujo no necesitas modificar CORS de Inventory ni publicar el puerto de PostgreSQL.
