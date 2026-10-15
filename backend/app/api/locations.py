from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import Location, User, UserRole
from app.schemas.location import LocationCreate, LocationResponse, LocationUpdate
from app.api.auth import get_current_user, reject_consulta

router = APIRouter(prefix="/locations", tags=["locations"])

def build_full_path(building: str, floor: str, room_or_office: str, rack_or_shelf: str = None, box_or_area: str = None) -> str:
    """Une edificio, piso, sala, rack y caja en una sola ruta legible.
    Devuelve el texto separado por « > », omitiendo rack o caja vacíos.
    """
    parts = [building.strip(), floor.strip(), room_or_office.strip()]
    if rack_or_shelf and rack_or_shelf.strip():
        parts.append(rack_or_shelf.strip())
    if box_or_area and box_or_area.strip():
        parts.append(box_or_area.strip())
    return " > ".join(parts)

@router.get("/", response_model=List[LocationResponse])
def get_locations(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Lista las ubicaciones por su ruta completa.
    Devuelve todas las ubicaciones registradas.
    """
    return db.query(Location).order_by(Location.full_path.asc()).all()

@router.post("/", response_model=LocationResponse, status_code=status.HTTP_201_CREATED)
def create_location(
    location_in: LocationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Registra una ubicación y calcula su ruta, rechazando una ruta ya existente.
    Devuelve la ubicación nueva. Consulta no puede crearla.
    """
    reject_consulta(current_user, "No tiene permisos para registrar ubicaciones.")

    bldg = (location_in.building or "Blue Hawk").strip()
    floor = location_in.floor.strip()
    room = location_in.room_or_office.strip()
    rack = location_in.rack_or_shelf.strip() if location_in.rack_or_shelf else None
    box = location_in.box_or_area.strip() if location_in.box_or_area else None

    if not floor or not room:
        raise HTTPException(status_code=400, detail="El piso y la sala/oficina son obligatorios.")

    full_path = build_full_path(bldg, floor, room, rack, box)

    existing = db.query(Location).filter(Location.full_path.ilike(full_path)).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Ya existe una ubicación registrada con la ruta '{existing.full_path}'."
        )

    new_loc = Location(
        building=bldg,
        floor=floor,
        room_or_office=room,
        rack_or_shelf=rack,
        box_or_area=box,
        full_path=full_path
    )
    db.add(new_loc)
    db.commit()
    db.refresh(new_loc)
    return new_loc

@router.put("/{location_id}", response_model=LocationResponse)
def update_location(
    location_id: int,
    location_in: LocationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Actualiza los tramos de la ubicación y vuelve a armar la ruta si cambió.
    Devuelve la ubicación guardada.
    """
    reject_consulta(current_user, "No tiene permisos para modificar ubicaciones.")

    loc = db.query(Location).filter(Location.id == location_id).first()
    if not loc:
        raise HTTPException(status_code=404, detail="Ubicación no encontrada.")

    bldg = (location_in.building if location_in.building is not None else loc.building).strip()
    floor = (location_in.floor if location_in.floor is not None else loc.floor).strip()
    room = (location_in.room_or_office if location_in.room_or_office is not None else loc.room_or_office).strip()
    rack = location_in.rack_or_shelf.strip() if location_in.rack_or_shelf is not None else loc.rack_or_shelf
    box = location_in.box_or_area.strip() if location_in.box_or_area is not None else loc.box_or_area

    if not floor or not room:
        raise HTTPException(status_code=400, detail="El piso y la sala/oficina son obligatorios.")

    new_full_path = build_full_path(bldg, floor, room, rack, box)

    # Check collision if path changed
    if new_full_path.lower() != loc.full_path.lower():
        existing = db.query(Location).filter(Location.full_path.ilike(new_full_path), Location.id != location_id).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"Ya existe una ubicación con la ruta '{existing.full_path}'.")

    loc.building = bldg
    loc.floor = floor
    loc.room_or_office = room
    loc.rack_or_shelf = rack
    loc.box_or_area = box
    loc.full_path = new_full_path

    db.commit()
    db.refresh(loc)
    return loc

@router.delete("/{location_id}")
def delete_location(
    location_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Elimina la ubicación solo si ningún artículo está allí.
    Devuelve el id y un mensaje. Solo admin o encargado.
    """
    if current_user.role not in [UserRole.ADMIN.value, UserRole.ENCARGADO.value]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Solo Administradores o Encargados pueden eliminar ubicaciones.")

    loc = db.query(Location).filter(Location.id == location_id).first()
    if not loc:
        raise HTTPException(status_code=404, detail="Ubicación no encontrada.")

    # Check if assets exist
    from app.db.models import Asset
    linked_count = db.query(Asset).filter(Asset.location_id == location_id).count()
    if linked_count > 0:
        raise HTTPException(
            status_code=400,
            detail=f"No se puede eliminar la ubicación '{loc.full_path}' porque tiene {linked_count} artículo(s) asignado(s). Reubíquelos primero."
        )

    db.delete(loc)
    db.commit()
    return {"message": f"Ubicación '{loc.full_path}' eliminada exitosamente.", "id": location_id}
