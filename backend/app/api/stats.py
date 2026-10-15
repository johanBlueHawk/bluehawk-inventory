from typing import Dict, Any
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload
from app.db.database import get_db
from app.db.models import Asset, AssetStatus, AuditLog, Category, User
from app.schemas.asset import AssetResponse, AuditLogResponse
from app.api.auth import get_current_user

router = APIRouter(prefix="/stats", tags=["stats"])

@router.get("/dashboard")
def get_dashboard_metrics(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)) -> Dict[str, Any]:
    """Cuenta artículos por estado, préstamos vencidos, categorías y la actividad reciente.
    Devuelve los contadores, el top de categorías y las últimas altas y bitácoras.
    """
    total_assets = db.query(Asset).count()
    active_assets = db.query(Asset).filter(Asset.status == AssetStatus.ACTIVO.value).count()
    in_storage_assets = db.query(Asset).filter(Asset.status == AssetStatus.EN_ALMACEN.value).count()
    assigned_assets = db.query(Asset).filter(Asset.status == AssetStatus.ASIGNADO.value).count()
    damaged_assets = db.query(Asset).filter(Asset.status == AssetStatus.DANADO.value).count()
    repairing_assets = db.query(Asset).filter(Asset.status == AssetStatus.EN_REPARACION.value).count()
    new_assets = db.query(Asset).filter(Asset.status == AssetStatus.NUEVO.value).count()
    retired_assets = db.query(Asset).filter(Asset.status.in_([AssetStatus.RETIRADO.value, AssetStatus.DESECHADO.value])).count()
    from datetime import datetime, timezone
    from sqlalchemy import or_
    now = datetime.now(timezone.utc)
    active_loans = db.query(Asset).filter(
        or_(Asset.status == AssetStatus.ASIGNADO.value, Asset.assigned_to.isnot(None)),
        Asset.loan_due_date.isnot(None)
    ).count()
    overdue_loans = db.query(Asset).filter(
        or_(Asset.status == AssetStatus.ASIGNADO.value, Asset.assigned_to.isnot(None)),
        Asset.loan_due_date < now
    ).count()

    # Category counts
    category_counts = (
        db.query(Category.name, func.count(Asset.id))
        .outerjoin(Asset, Category.id == Asset.category_id)
        .group_by(Category.name)
        .order_by(func.count(Asset.id).desc())
        .limit(6)
        .all()
    )

    # Latest 6 registered assets
    recent_assets = (
        db.query(Asset)
        .options(joinedload(Asset.category), joinedload(Asset.location), joinedload(Asset.photos))
        .order_by(Asset.created_at.desc())
        .limit(6)
        .all()
    )

    # Latest 6 audit logs
    recent_audits = (
        db.query(AuditLog)
        .order_by(AuditLog.created_at.desc())
        .limit(6)
        .all()
    )

    return {
        "counters": {
            "total": total_assets,
            "activo": active_assets,
            "en_almacen": in_storage_assets,
            "asignado": assigned_assets,
            "danado": damaged_assets,
            "en_reparacion": repairing_assets,
            "nuevo": new_assets,
            "retirado": retired_assets,
            "prestamos_activos": active_loans,
            "prestamos_vencidos": overdue_loans
        },
        "by_category": [{"category": name, "count": count} for name, count in category_counts],
        "recent_assets": [
            {
                "id": a.id,
                "internal_code": a.internal_code,
                "name": a.name,
                "brand": a.brand,
                "model": a.model,
                "status": a.status,
                "category": a.category.name if a.category else None,
                "location": a.location.full_path if a.location else None,
                "created_at": a.created_at
            }
            for a in recent_assets
        ],
        "recent_activities": [
            {
                "id": log.id,
                "asset_id": log.asset_id,
                "user_name": log.user_name,
                "action": log.action,
                "field_name": log.field_name,
                "old_value": log.old_value,
                "new_value": log.new_value,
                "created_at": log.created_at
            }
            for log in recent_audits
        ]
    }
