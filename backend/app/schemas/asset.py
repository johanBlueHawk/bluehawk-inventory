from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel
from app.schemas.category import CategoryResponse
from app.schemas.location import LocationResponse

class PhotoResponse(BaseModel):
    """Foto de un artículo tal como se entrega en la API."""
    id: int
    file_path: str
    is_primary: bool
    caption: Optional[str] = None
    uploaded_at: datetime

    class Config:
        from_attributes = True

class AuditLogResponse(BaseModel):
    """Entrada de bitácora tal como se entrega en la ficha del artículo."""
    id: int
    asset_id: Optional[int] = None
    user_id: Optional[int] = None
    user_name: str
    action: str
    field_name: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class AssetBase(BaseModel):
    """Campos editables de un artículo, compartidos por el alta y la respuesta."""
    name: str
    description: Optional[str] = None
    category_id: int
    brand: Optional[str] = None
    model: Optional[str] = None
    serial_number: Optional[str] = None
    mac_address: Optional[str] = None
    location_id: int
    status: Optional[str] = "Activo"
    assigned_to: Optional[str] = None
    loan_start_date: Optional[datetime] = None
    loan_due_date: Optional[datetime] = None
    purchase_date: Optional[str] = None
    warranty_expiry: Optional[str] = None
    supplier: Optional[str] = None
    notes: Optional[str] = None

class AssetCreate(AssetBase):
    """Cuerpo para registrar un artículo. Hereda todos los campos de AssetBase."""
    pass

class AssetUpdate(BaseModel):
    """Cuerpo para modificar un artículo. Cada campo es opcional y solo se aplica si viene en la petición."""
    name: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[int] = None
    brand: Optional[str] = None
    model: Optional[str] = None
    serial_number: Optional[str] = None
    mac_address: Optional[str] = None
    location_id: Optional[int] = None
    status: Optional[str] = None
    assigned_to: Optional[str] = None
    loan_start_date: Optional[datetime] = None
    loan_due_date: Optional[datetime] = None
    purchase_date: Optional[str] = None
    warranty_expiry: Optional[str] = None
    supplier: Optional[str] = None
    notes: Optional[str] = None

class AssetResponse(AssetBase):
    """Ficha completa: código, fechas, categoría, ubicación, fotos y bitácora."""
    id: int
    internal_code: str
    created_by_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    category: Optional[CategoryResponse] = None
    location: Optional[LocationResponse] = None
    photos: List[PhotoResponse] = []
    audit_logs: List[AuditLogResponse] = []

    class Config:
        from_attributes = True

class SerialCheckResponse(BaseModel):
    """Resultado de buscar una serie: si existe y, en ese caso, a qué artículo pertenece."""
    exists: bool
    asset_id: Optional[int] = None
    internal_code: Optional[str] = None
    name: Optional[str] = None
