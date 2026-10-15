from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import User, UserRole
from app.schemas.user import UserResponse, UserCreate, UserUpdate
from app.core.security import get_password_hash
from app.api.auth import get_current_user

router = APIRouter(prefix="/users", tags=["users"])

def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Exige que la sesión pertenezca a un administrador.
    Devuelve ese usuario, o 403 si el rol es otro.
    """
    if current_user.role != UserRole.ADMIN.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acceso denegado: Esta operación requiere privilegios de Administrador.",
        )
    return current_user

@router.get("/", response_model=List[UserResponse])
def get_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """Lista las cuentas del sistema en orden de id.
    Devuelve todos los usuarios, activos e inactivos.
    """
    return db.query(User).order_by(User.id.asc()).all()

@router.get("/{user_id}", response_model=UserResponse)
def get_user_by_id(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """Busca una cuenta por id.
    Devuelve el usuario, o 404 si no existe.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado")
    return user

@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    user_in: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """Crea una cuenta si el usuario, el correo y el rol son válidos y la contraseña tiene al menos 8 caracteres.
    Devuelve el usuario nuevo.
    """
    # Check existing username
    if db.query(User).filter(User.username == user_in.username).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"El nombre de usuario '{user_in.username}' ya está registrado.",
        )
    
    # Check existing email
    if db.query(User).filter(User.email == user_in.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"El correo electrónico '{user_in.email}' ya está en uso.",
        )
    
    # Validate role
    valid_roles = [r.value for r in UserRole]
    if user_in.role not in valid_roles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Rol '{user_in.role}' inválido. Roles permitidos: {', '.join(valid_roles)}",
        )

    if len(user_in.password.strip()) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La contraseña debe tener al menos 8 caracteres.",
        )

    new_user = User(
        username=user_in.username.strip().lower(),
        email=user_in.email.strip().lower(),
        full_name=user_in.full_name.strip(),
        role=user_in.role,
        hashed_password=get_password_hash(user_in.password),
        is_active=user_in.is_active if user_in.is_active is not None else True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@router.put("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    user_in: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """Actualiza nombre, correo, rol, estado o contraseña, e impide que un admin se quite el acceso a sí mismo.
    Devuelve el usuario guardado.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado")

    # Safety: Cannot deactivate own account or revoke own admin status
    if current_user.id == user.id:
        if user_in.is_active is False:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No puede desactivar su propia cuenta de Administrador.",
            )
        if user_in.role and user_in.role != UserRole.ADMIN.value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No puede revocar sus propios privilegios de Administrador.",
            )

    # Check email duplicate if changed
    if user_in.email and user_in.email.strip().lower() != user.email:
        existing = db.query(User).filter(User.email == user_in.email.strip().lower()).first()
        if existing and existing.id != user.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"El correo '{user_in.email}' ya pertenece a otro usuario.",
            )
        user.email = user_in.email.strip().lower()

    if user_in.full_name is not None:
        user.full_name = user_in.full_name.strip()

    if user_in.role is not None:
        valid_roles = [r.value for r in UserRole]
        if user_in.role not in valid_roles:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Rol '{user_in.role}' inválido.",
            )
        user.role = user_in.role

    if user_in.is_active is not None:
        user.is_active = user_in.is_active

    if user_in.password and len(user_in.password.strip()) > 0:
        if len(user_in.password.strip()) < 8:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="La nueva contraseña debe tener al menos 8 caracteres.",
            )
        user.hashed_password = get_password_hash(user_in.password.strip())

    db.commit()
    db.refresh(user)
    return user

@router.delete("/{user_id}")
def delete_or_deactivate_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """Desactiva la cuenta para conservar la bitácora; no borra la fila.
    Devuelve el id y un mensaje. Un admin no puede desactivarse a sí mismo.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado")

    if current_user.id == user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No puede eliminar ni desactivar su propia cuenta de Administrador.",
        )

    # Soft delete (deactivate) to protect audit log integrity
    user.is_active = False
    db.commit()
    return {"message": f"Usuario '{user.username}' desactivado exitosamente.", "id": user.id}
