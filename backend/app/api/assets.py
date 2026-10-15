from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, desc, asc, func
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import Asset, AuditLog, Location, User, UserRole, AssetStatus
from app.schemas.asset import AssetCreate, AssetUpdate, AssetResponse, SerialCheckResponse
from app.api.asset_codes import asset_detail_query, generate_internal_code
from app.api.auth import get_current_user, reject_consulta

router = APIRouter(prefix="/assets", tags=["assets"])
LOAN_DAYS = 15
STATUSES_THAT_CLOSE_LOAN = (
    AssetStatus.ACTIVO.value,
    AssetStatus.EN_ALMACEN.value,
    AssetStatus.RETIRADO.value,
    AssetStatus.DESECHADO.value,
)

def person_holds_asset(status: Optional[str], assigned_to: Optional[str]) -> bool:
    """Indica si el artículo está asignado por estado o por un nombre de responsable.
    Devuelve True cuando corresponde abrir o conservar el préstamo.
    """
    return status == AssetStatus.ASIGNADO.value or bool(assigned_to and assigned_to.strip())

def ensure_loan_window(start: Optional[datetime], due: Optional[datetime], assigned: bool):
    """Abre un préstamo de 15 días si está asignado y todavía no tiene fecha de inicio.
    Devuelve inicio y vencimiento. Si no aplica, devuelve las mismas fechas recibidas.
    """
    if assigned and not start:
        start = datetime.now(timezone.utc)
        due = start + timedelta(days=LOAN_DAYS)
    return start, due

def apply_loan_on_update(asset: Asset) -> None:
    """Después de editar, abre 15 días si queda asignado sin inicio, o cierra el préstamo si volvió a stock o se retiró.
    No devuelve nada. Modifica las fechas del artículo.
    """
    if person_holds_asset(asset.status, asset.assigned_to):
        start, due = ensure_loan_window(asset.loan_start_date, asset.loan_due_date, True)
        asset.loan_start_date = start
        asset.loan_due_date = due
    elif asset.status in STATUSES_THAT_CLOSE_LOAN:
        asset.loan_start_date = None
        asset.loan_due_date = None

@router.get("/check-serial/{serial_number}", response_model=SerialCheckResponse)
def check_serial(serial_number: str, exclude_id: Optional[int] = None, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Busca un número de serie ya registrado, sin distinguir mayúsculas ni espacios.
    Devuelve si existe y, cuando existe, el id, el código interno y el nombre.
    """
    clean_serial = serial_number.strip()
    if not clean_serial:
        return {"exists": False}
    query = db.query(Asset).filter(func.upper(func.trim(Asset.serial_number)) == clean_serial.upper())
    if exclude_id:
        query = query.filter(Asset.id != exclude_id)
    existing = query.first()
    if existing:
        return {
            "exists": True,
            "asset_id": existing.id,
            "internal_code": existing.internal_code,
            "name": existing.name
        }
    return {"exists": False}

@router.get("/", response_model=List[AssetResponse])
def get_assets(
    query: Optional[str] = None,
    category_id: Optional[int] = None,
    location_id: Optional[int] = None,
    status: Optional[str] = None,
    sort_by: Optional[str] = "date_desc",
    skip: int = Query(0, ge=0),
    limit: Optional[int] = Query(None, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Lista artículos filtrados por texto, categoría, ubicación y estado.
    Devuelve la página pedida, ordenada según sort_by.
    """
    stmt = asset_detail_query(db)

    if query:
        q = f"%{query.strip()}%"
        stmt = stmt.filter(
            or_(
                Asset.name.ilike(q),
                Asset.internal_code.ilike(q),
                Asset.serial_number.ilike(q),
                Asset.brand.ilike(q),
                Asset.model.ilike(q),
                Asset.mac_address.ilike(q),
                Asset.description.ilike(q)
            )
        )

    if category_id:
        stmt = stmt.filter(Asset.category_id == category_id)

    if location_id:
        stmt = stmt.filter(Asset.location_id == location_id)

    if status and status != "Todos":
        stmt = stmt.filter(Asset.status == status)

    if sort_by == "date_asc":
        stmt = stmt.order_by(asc(Asset.created_at))
    elif sort_by == "name_asc":
        stmt = stmt.order_by(asc(Asset.name))
    elif sort_by == "name_desc":
        stmt = stmt.order_by(desc(Asset.name))
    elif sort_by == "location":
        stmt = stmt.join(Asset.location).order_by(asc(Location.full_path))
    else:  # default date_desc
        stmt = stmt.order_by(desc(Asset.created_at))

    if skip > 0:
        stmt = stmt.offset(skip)
    if limit is not None:
        stmt = stmt.limit(limit)

    return stmt.all()

@router.post("/", response_model=AssetResponse, status_code=status.HTTP_201_CREATED)
def create_asset(
    asset_in: AssetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Registra un artículo, rechaza serie o MAC duplicadas y abre el préstamo de 15 días si queda asignado.
    Devuelve el artículo creado, con su código interno y la bitácora de alta.
    """
    reject_consulta(current_user, "El rol de Consulta no tiene permisos para registrar artículos")

    # Validate duplicate serial if provided
    if asset_in.serial_number and asset_in.serial_number.strip():
        serial_clean = asset_in.serial_number.strip()
        existing = db.query(Asset).filter(func.upper(func.trim(Asset.serial_number)) == serial_clean.upper()).first()
        if existing:
            raise HTTPException(
                status_code=400,
                detail=f"Ya existe un artículo con el número de serie '{serial_clean}' ({existing.internal_code} - {existing.name})"
            )

    if asset_in.mac_address and asset_in.mac_address.strip():
        normalized = asset_in.mac_address.strip().upper().replace(":", "").replace("-", "").replace(".", "")
        mac_column = func.replace(func.replace(func.replace(func.upper(Asset.mac_address), ":", ""), "-", ""), ".", "")
        existing = db.query(Asset).filter(mac_column == normalized).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"La dirección MAC ya está registrada ({existing.internal_code} - {existing.name})")

    internal_code = generate_internal_code(db)

    loan_start, loan_due = ensure_loan_window(
        asset_in.loan_start_date,
        asset_in.loan_due_date,
        person_holds_asset(asset_in.status, asset_in.assigned_to),
    )

    new_asset = Asset(
        internal_code=internal_code,
        name=asset_in.name,
        description=asset_in.description,
        category_id=asset_in.category_id,
        brand=asset_in.brand,
        model=asset_in.model,
        serial_number=asset_in.serial_number.strip() if asset_in.serial_number else None,
        mac_address=asset_in.mac_address.strip() if asset_in.mac_address else None,
        location_id=asset_in.location_id,
        status=asset_in.status or AssetStatus.ACTIVO.value,
        assigned_to=asset_in.assigned_to,
        loan_start_date=loan_start,
        loan_due_date=loan_due,
        purchase_date=asset_in.purchase_date,
        warranty_expiry=asset_in.warranty_expiry,
        supplier=asset_in.supplier,
        notes=asset_in.notes,
        created_by_id=current_user.id
    )

    db.add(new_asset)
    db.commit()
    db.refresh(new_asset)

    # Add audit log
    audit = AuditLog(
        asset_id=new_asset.id,
        user_id=current_user.id,
        user_name=current_user.full_name,
        action="CREATE",
        field_name="Creación inicial",
        old_value=None,
        new_value=f"Artículo {new_asset.internal_code} registrado con estado '{new_asset.status}'",
        created_at=datetime.now(timezone.utc)
    )
    db.add(audit)
    db.commit()
    db.refresh(new_asset)

    return new_asset

@router.get("/code/{internal_code}", response_model=AssetResponse)
def get_asset_by_internal_code(internal_code: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Busca la ficha por código interno BH, sin distinguir mayúsculas.
    Devuelve el artículo con sus relaciones, o 404 si no existe.
    """
    clean_code = internal_code.strip()
    asset = asset_detail_query(db).filter(Asset.internal_code.ilike(clean_code)).first()

    if not asset:
        raise HTTPException(status_code=404, detail=f"No se encontró ningún artículo con código '{clean_code}'")
    return asset

@router.get("/{asset_id}", response_model=AssetResponse)
def get_asset_by_id(asset_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Carga la ficha completa de un artículo por su id.
    Devuelve el artículo con sus relaciones, o 404 si no existe.
    """
    asset = asset_detail_query(db).filter(Asset.id == asset_id).first()

    if not asset:
        raise HTTPException(status_code=404, detail="Artículo no encontrado")
    return asset

@router.put("/{asset_id}", response_model=AssetResponse)
def update_asset(
    asset_id: int,
    asset_update: AssetUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Actualiza los campos enviados, anota cada cambio en la bitácora y ajusta el plazo de préstamo.
    Devuelve el artículo ya guardado.
    """
    reject_consulta(current_user, "El rol de Consulta no tiene permisos para modificar artículos")

    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Artículo no encontrado")

    # Check serial collision
    if asset_update.serial_number and asset_update.serial_number.strip():
        serial_clean = asset_update.serial_number.strip()
        existing = db.query(Asset).filter(Asset.serial_number == serial_clean, Asset.id != asset.id).first()
        if existing:
            raise HTTPException(
                status_code=400,
                detail=f"El número de serie '{serial_clean}' ya está en uso por {existing.internal_code} - {existing.name}"
            )

    update_data = asset_update.model_dump(exclude_unset=True)
    for field, new_val in update_data.items():
        old_val = getattr(asset, field)
        if str(old_val) != str(new_val):
            setattr(asset, field, new_val)
            # Record audit entry
            action_type = "STATUS_CHANGE" if field == "status" else "UPDATE"
            db.add(AuditLog(
                asset_id=asset.id,
                user_id=current_user.id,
                user_name=current_user.full_name,
                action=action_type,
                field_name=field,
                old_value=str(old_val) if old_val is not None else "Ninguno",
                new_value=str(new_val) if new_val is not None else "Ninguno",
                created_at=datetime.now(timezone.utc)
            ))

    apply_loan_on_update(asset)

    asset.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(asset)
    return asset

@router.post("/{asset_id}/retire", response_model=AssetResponse)
def retire_asset(
    asset_id: int,
    action: str = Query("Retirado", pattern="^(Retirado|Desechado)$"),
    reason: Optional[str] = "Retiro operativo",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Pasa el artículo a Retirado o Desechado y deja constancia del motivo.
    Devuelve el artículo con el estado nuevo. Solo admin o encargado.
    """
    if current_user.role not in [UserRole.ADMIN.value, UserRole.ENCARGADO.value]:
        raise HTTPException(status_code=403, detail="Solo Administradores o Encargados pueden retirar o desechar artículos")

    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Artículo no encontrado")

    old_status = asset.status
    asset.status = action
    asset.updated_at = datetime.now(timezone.utc)

    db.add(AuditLog(
        asset_id=asset.id,
        user_id=current_user.id,
        user_name=current_user.full_name,
        action="RETIRE",
        field_name="status",
        old_value=old_status,
        new_value=f"{action} ({reason})",
        created_at=datetime.now(timezone.utc)
    ))

    db.commit()
    db.refresh(asset)
    return asset
