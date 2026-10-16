from typing import Optional
from pydantic import BaseModel

# Tramos de una ubicación: edificio, piso, sala, rack y caja.
class LocationBase(BaseModel):
    building: Optional[str] = "Blue Hawk"
    floor: str
    room_or_office: str
    rack_or_shelf: Optional[str] = None
    box_or_area: Optional[str] = None

# Cuerpo para registrar una ubicación. Hereda los tramos de LocationBase.
class LocationCreate(LocationBase):
    pass

# Cambios parciales de una ubicación. Los tramos omitidos conservan su valor.
class LocationUpdate(BaseModel):
    building: Optional[str] = None
    floor: Optional[str] = None
    room_or_office: Optional[str] = None
    rack_or_shelf: Optional[str] = None
    box_or_area: Optional[str] = None

# Ubicación guardada, con id y la ruta completa calculada.
class LocationResponse(LocationBase):
    id: int
    full_path: str

    class Config:
        from_attributes = True
