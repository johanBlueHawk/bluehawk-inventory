import os
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.database import get_db
from app.db.models import Asset, AssetPhoto, AuditLog, User
from app.api.auth import get_current_user

router = APIRouter(prefix="/photos", tags=["photos"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

@router.post("/upload/{asset_id}")
async def upload_asset_photo(
    asset_id: int,
    file: UploadFile = File(...),
    caption: str = Form(None),
    is_primary: bool = Form(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Guarda una foto JPG, PNG o WebP de hasta 10 MB y la anota en la bitácora.
    Devuelve el id, la ruta y si quedó como foto principal.
    """
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Artículo no encontrado")

    # Validate file extension
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS or file.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Formato de imagen inválido ({file.content_type}). Solo se admiten JPG, PNG y WebP."
        )

    # Read and check size
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail=f"El archivo excede el tamaño máximo permitido de 10 MB."
        )

    # Save to disk
    unique_name = f"asset_{asset_id}_{uuid.uuid4().hex[:10]}{ext}"
    file_path_on_disk = os.path.join(settings.UPLOAD_DIR, unique_name)

    with open(file_path_on_disk, "wb") as f:
        f.write(contents)

    relative_url = f"/uploads/assets/{unique_name}"

    # If marked as primary, unmark previous primary photos
    if is_primary:
        db.query(AssetPhoto).filter(AssetPhoto.asset_id == asset_id).update({"is_primary": False})

    photo = AssetPhoto(
        asset_id=asset_id,
        file_path=relative_url,
        is_primary=is_primary,
        caption=caption or "Foto tomada desde BlueHawk Inventory",
        uploaded_at=datetime.now(timezone.utc)
    )
    db.add(photo)

    # Audit log
    db.add(AuditLog(
        asset_id=asset_id,
        user_id=current_user.id,
        user_name=current_user.full_name,
        action="UPDATE",
        field_name="Fotografía",
        old_value=None,
        new_value=f"Nueva fotografía agregada ({file.filename})",
        created_at=datetime.now(timezone.utc)
    ))

    db.commit()
    db.refresh(photo)

    return {
        "message": "Fotografía subida exitosamente",
        "photo": {
            "id": photo.id,
            "file_path": photo.file_path,
            "is_primary": photo.is_primary,
            "caption": photo.caption
        }
    }
