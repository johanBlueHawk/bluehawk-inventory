"""Códigos internos de inventario y la consulta de ficha con sus relaciones."""
from datetime import datetime, timezone

from sqlalchemy.orm import Session, joinedload

from app.db.models import Asset


def generate_internal_code(db: Session) -> str:
    """Calcula el siguiente código BH-año-secuencia según el mayor ya guardado.
    Devuelve el código nuevo, por ejemplo BH-2026-0007.
    """
    current_year = datetime.now(timezone.utc).year
    prefix = f"BH-{current_year}-"
    assets = db.query(Asset.internal_code).filter(Asset.internal_code.like(f"{prefix}%")).all()
    highest = 0
    for (code,) in assets:
        try:
            num = int(code.replace(prefix, ""))
            if num > highest:
                highest = num
        except ValueError:
            continue
    new_num = highest + 1
    return f"{prefix}{new_num:04d}"


def asset_detail_query(db: Session):
    """Arma la consulta de artículos con categoría, ubicación, fotos y bitácora.
    Devuelve el query listo para filtrar, ordenar o tomar un registro.
    """
    return db.query(Asset).options(
        joinedload(Asset.category),
        joinedload(Asset.location),
        joinedload(Asset.photos),
        joinedload(Asset.audit_logs)
    )
