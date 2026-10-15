from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
import jwt

from app.core.config import settings
from app.core.security import verify_password, create_access_token
from app.db.database import get_db
from app.db.models import User, UserRole
from app.schemas.user import UserResponse, Token, UserLogin

router = APIRouter(prefix="/auth", tags=["auth"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/auth/token", auto_error=False)

def reject_consulta(user: User, detail: str) -> None:
    """Impide que el rol Consulta escriba. Cada ruta conserva su propio texto.
    No devuelve nada. Lanza 403 con ese texto cuando el usuario es Consulta.
    """
    if user.role == UserRole.CONSULTA.value:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=detail)

def user_from_access_token(token: Optional[str], db: Session) -> User:
    """Decodifica el JWT y carga la cuenta activa que representa.
    Devuelve el usuario, o 401/403/404 si el token falta, no vale o la cuenta está suspendida.
    """
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No autenticado. Debe iniciar sesión.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise jwt.InvalidTokenError("missing subject")
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token inválido o expirado")

    user = db.query(User).filter(User.username == username).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cuenta de usuario desactivada o suspendida.")
    return user

def issue_login_token(username: str, password: str, db: Session, invalid_detail: str):
    """Comprueba usuario y contraseña y firma la sesión.
    Devuelve el token Bearer y la ficha. El texto de credenciales inválidas lo elige cada ruta.
    """
    user = db.query(User).filter(User.username == username).first()
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=invalid_detail,
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cuenta de usuario desactivada o suspendida. Contacte a la Gerencia de IT.",
        )
    return {
        "access_token": create_access_token(subject=user.username),
        "token_type": "bearer",
        "user": user
    }

def get_current_user(token: Optional[str] = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    """Valida el JWT del encabezado y carga el usuario activo que representa.
    Devuelve el usuario, o 401/403 si el token falta, expiró o la cuenta está suspendida.
    """
    return user_from_access_token(token, db)

def get_current_user_from_token_or_query(
    header_token: Optional[str] = Depends(oauth2_scheme),
    token: Optional[str] = None,
    db: Session = Depends(get_db)
) -> User:
    """Acepta el JWT del encabezado o de la query, para descargas que no pueden enviar Bearer.
    Devuelve el mismo usuario activo que get_current_user.
    """
    return user_from_access_token(header_token or token, db)

@router.post("/token", response_model=Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """Comprueba usuario y contraseña enviados como formulario OAuth2.
    Devuelve el token Bearer y la ficha del usuario.
    """
    return issue_login_token(
        form_data.username,
        form_data.password,
        db,
        "Credenciales incorrectas (usuario o contraseña)",
    )

@router.post("/login", response_model=Token)
def login_json(credentials: UserLogin, db: Session = Depends(get_db)):
    """Comprueba usuario y contraseña enviados en JSON, que es el acceso de la aplicación.
    Devuelve el token Bearer y la ficha del usuario.
    """
    return issue_login_token(credentials.username, credentials.password, db, "Usuario o contraseña incorrectos")

@router.get("/me", response_model=UserResponse)
def read_users_me(current_user: User = Depends(get_current_user)):
    """Identifica la sesión actual.
    Devuelve el usuario del token, sin volver a consultar credenciales.
    """
    return current_user


