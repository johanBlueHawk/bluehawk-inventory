import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, Enum
from sqlalchemy.orm import relationship
from app.db.database import Base

class UserRole(str, enum.Enum):
    """Roles de acceso: admin, técnico, encargado y consulta."""
    ADMIN = "admin"
    TECNICO = "tecnico"
    ENCARGADO = "encargado"
    CONSULTA = "consulta"

class AssetStatus(str, enum.Enum):
    """Estados operativos de un artículo, desde Nuevo hasta Desechado."""
    NUEVO = "Nuevo"
    ACTIVO = "Activo"
    EN_ALMACEN = "En almacén"
    ASIGNADO = "Asignado"
    EN_REPARACION = "En reparación"
    DANADO = "Dañado"
    PERDIDO = "Perdido"
    RETIRADO = "Retirado"
    DESECHADO = "Desechado"

class User(Base):
    """Cuenta de acceso: credenciales, nombre, rol y si sigue activa."""
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(100), nullable=False)
    role = Column(String(20), default=UserRole.TECNICO.value, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    created_assets = relationship("Asset", back_populates="creator")
    audit_logs = relationship("AuditLog", back_populates="user")

class Category(Base):
    """Tipo de equipo del catálogo, con nombre único e icono."""
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, nullable=False)
    icon = Column(String(50), default="box")
    description = Column(String(255), nullable=True)

    assets = relationship("Asset", back_populates="category")

class Location(Base):
    """Lugar físico del edificio, desglosado y también como ruta completa."""
    __tablename__ = "locations"

    id = Column(Integer, primary_key=True, index=True)
    building = Column(String(50), default="Blue Hawk", nullable=False)
    floor = Column(String(50), nullable=False)  # e.g., "Piso 1", "Piso 2", "Sótano"
    room_or_office = Column(String(100), nullable=False)  # e.g., "Sala de Servidores", "Almacén"
    rack_or_shelf = Column(String(100), nullable=True)  # e.g., "Rack 01", "Estante B"
    box_or_area = Column(String(100), nullable=True)  # e.g., "U12", "Caja 03"
    full_path = Column(String(255), nullable=False)

    assets = relationship("Asset", back_populates="location")

class Asset(Base):
    """Artículo del inventario: código interno, serie, MAC, estado, asignación y préstamo."""
    __tablename__ = "assets"

    id = Column(Integer, primary_key=True, index=True)
    internal_code = Column(String(50), unique=True, index=True, nullable=False)  # BH-2026-0001
    name = Column(String(150), index=True, nullable=False)
    description = Column(Text, nullable=True)

    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False)
    brand = Column(String(100), nullable=True)
    model = Column(String(100), nullable=True)
    serial_number = Column(String(100), index=True, nullable=True)
    mac_address = Column(String(50), nullable=True)

    location_id = Column(Integer, ForeignKey("locations.id"), nullable=False)
    status = Column(String(30), default=AssetStatus.ACTIVO.value, nullable=False)
    assigned_to = Column(String(100), nullable=True)
    loan_start_date = Column(DateTime, nullable=True)
    loan_due_date = Column(DateTime, nullable=True)

    purchase_date = Column(String(30), nullable=True)
    warranty_expiry = Column(String(30), nullable=True)
    supplier = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)

    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    category = relationship("Category", back_populates="assets")
    location = relationship("Location", back_populates="assets")
    creator = relationship("User", back_populates="created_assets")
    photos = relationship("AssetPhoto", back_populates="asset", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="asset", passive_deletes=True)

class AssetPhoto(Base):
    """Foto asociada a un artículo, con ruta, pie y marca de foto principal."""
    __tablename__ = "asset_photos"

    id = Column(Integer, primary_key=True, index=True)
    asset_id = Column(Integer, ForeignKey("assets.id"), nullable=False)
    file_path = Column(String(255), nullable=False)
    is_primary = Column(Boolean, default=False)
    caption = Column(String(255), nullable=True)
    uploaded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    asset = relationship("Asset", back_populates="photos")

class AuditLog(Base):
    """Registro inmutable de un cambio: quién, qué campo, valor anterior y valor nuevo."""
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    asset_id = Column(Integer, ForeignKey("assets.id"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_name = Column(String(100), nullable=False)
    action = Column(String(50), nullable=False)  # CREATE, UPDATE, RETIRE, STATUS_CHANGE
    field_name = Column(String(50), nullable=True)
    old_value = Column(Text, nullable=True)
    new_value = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    asset = relationship("Asset", back_populates="audit_logs")
    user = relationship("User", back_populates="audit_logs")
