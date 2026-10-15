import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response as StarletteResponse

from app.core.config import settings
from app.db.database import engine, Base
from app.db.seed_demo import seed_database
from app.api.auth import router as auth_router
from app.api.assets import router as assets_router
from app.api.categories import router as categories_router
from app.api.locations import router as locations_router
from app.api.stats import router as stats_router
from app.api.photos import router as photos_router
from app.api.import_export import router as import_export_router
from app.api.ai_assist import router as ai_assist_router
from app.api.users import router as users_router


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Agrega cabeceras de seguridad a cada respuesta HTTP."""
    async def dispatch(self, request: Request, call_next):
        """Aplica nosniff, anti-clickjacking y, en producción, HSTS.
        Devuelve la respuesta ya con esas cabeceras.
        """
        response: StarletteResponse = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(self), microphone=(), geolocation=(), payment=()"
        # HSTS only makes sense behind TLS in production
        if settings.ENVIRONMENT == "production":
            response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains; preload"
        return response


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="API REST para el sistema de inventario del edificio Blue Hawk Technologies"
)

# Security headers middleware
app.add_middleware(SecurityHeadersMiddleware)

# CORS configuration — restricted to authorized origins only
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.BACKEND_CORS_ORIGINS.split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Static file serving for uploads
upload_dir = os.path.abspath(os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads"))
os.makedirs(os.path.join(upload_dir, "assets"), exist_ok=True)
app.mount("/uploads", StaticFiles(directory=upload_dir), name="uploads")

# Include API Routers
api_prefix = settings.API_V1_STR
app.include_router(auth_router, prefix=api_prefix)
app.include_router(users_router, prefix=api_prefix)
app.include_router(assets_router, prefix=api_prefix)
app.include_router(categories_router, prefix=api_prefix)
app.include_router(locations_router, prefix=api_prefix)
app.include_router(stats_router, prefix=api_prefix)
app.include_router(photos_router, prefix=api_prefix)
app.include_router(import_export_router, prefix=api_prefix)
app.include_router(ai_assist_router, prefix=api_prefix)

@app.on_event("startup")
def on_startup():
    """Crea las tablas que falten y carga los datos de demostración si aún no existen.
    No devuelve valor; un fallo de base de datos aborta el arranque.
    """
    Base.metadata.create_all(bind=engine)
    seed_database()

@app.get("/")
def root():
    """Presenta el servicio en la raíz.
    Devuelve el nombre, el estado, la versión y la ruta de la documentación.
    """
    return {
        "app": "BlueHawk Inventory API",
        "status": "online",
        "version": settings.VERSION,
        "docs": "/docs"
    }

@app.get("/health")
@app.get(f"{settings.API_V1_STR}/health")
def health_check():
    """Confirma que el proceso está atendiendo peticiones.
    Devuelve el estado healthy y la versión.
    """
    return {"status": "healthy", "version": settings.VERSION}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
