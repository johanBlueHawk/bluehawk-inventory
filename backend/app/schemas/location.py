from typing import Optional
from pydantic import BaseModel

class LocationBase(BaseModel):
    """Tramos de una ubicación: edificio, piso, sala, rack y caja."""
    building: Optional[str] = "Blue Hawk"
    floor: str
    room_or_office: str
    rack_or_shelf: Optional[str] = None
    box_or_area: Optional[str] = None

class LocationCreate(LocationBase):
    """Cuerpo para registrar una ubicación. Hereda los tramos de LocationBase."""
    pass

class LocationUpdate(BaseModel):
    """Cambios parciales de una ubicación. Los tramos omitidos conservan su valor."""
    building: Optional[str] = None
    floor: Optional[str] = None
    room_or_office: Optional[str] = None
    rack_or_shelf: Optional[str] = None
    box_or_area: Optional[str] = None

class LocationResponse(LocationBase):
    """Ubicación guardada, con id y la ruta completa calculada."""
    id: int
    full_path: str

    class Config:
        from_attributes = True
