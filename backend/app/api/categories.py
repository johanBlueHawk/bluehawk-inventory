from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import Category, User, UserRole
from app.schemas.category import CategoryCreate, CategoryResponse, CategoryUpdate
from app.api.auth import get_current_user, reject_consulta

router = APIRouter(prefix="/categories", tags=["categories"])

@router.get("/", response_model=List[CategoryResponse])
def get_categories(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Lista las categorías ordenadas por nombre.
    Devuelve todas las categorías del catálogo.
    """
    return db.query(Category).order_by(Category.name.asc()).all()

@router.post("/", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(
    category_in: CategoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Crea una categoría si el nombre no está vacío ni repetido.
    Devuelve la categoría nueva. Consulta no puede crearla.
    """
    reject_consulta(current_user, "No tiene permisos para crear categorías.")

    clean_name = category_in.name.strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="El nombre de la categoría es obligatorio.")

    existing = db.query(Category).filter(Category.name.ilike(clean_name)).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Ya existe una categoría con el nombre '{existing.name}'."
        )

    new_cat = Category(
        name=clean_name,
        icon=category_in.icon.strip() if category_in.icon else "box",
        description=category_in.description.strip() if category_in.description else None
    )
    db.add(new_cat)
    db.commit()
    db.refresh(new_cat)
    return new_cat

@router.put("/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: int,
    category_in: CategoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Cambia nombre, icono o descripción, rechazando un nombre que ya use otra categoría.
    Devuelve la categoría guardada.
    """
    reject_consulta(current_user, "No tiene permisos para modificar categorías.")

    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Categoría no encontrada.")

    if category_in.name and category_in.name.strip():
        clean_name = category_in.name.strip()
        existing = db.query(Category).filter(Category.name.ilike(clean_name), Category.id != category_id).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"Ya existe una categoría con el nombre '{existing.name}'.")
        cat.name = clean_name

    if category_in.icon is not None:
        cat.icon = category_in.icon.strip() or "box"

    if category_in.description is not None:
        cat.description = category_in.description.strip() or None

    db.commit()
    db.refresh(cat)
    return cat

@router.delete("/{category_id}")
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Elimina la categoría solo si ningún artículo la usa.
    Devuelve el id y un mensaje. Solo admin o encargado.
    """
    if current_user.role not in [UserRole.ADMIN.value, UserRole.ENCARGADO.value]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Solo Administradores o Encargados pueden eliminar categorías.")

    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Categoría no encontrada.")

    # Check if assets exist
    from app.db.models import Asset
    linked_count = db.query(Asset).filter(Asset.category_id == category_id).count()
    if linked_count > 0:
        raise HTTPException(
            status_code=400,
            detail=f"No se puede eliminar la categoría '{cat.name}' porque tiene {linked_count} artículo(s) asignado(s). Reasígnelos primero."
        )

    db.delete(cat)
    db.commit()
    return {"message": f"Categoría '{cat.name}' eliminada exitosamente.", "id": category_id}
