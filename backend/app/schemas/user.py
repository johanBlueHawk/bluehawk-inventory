from datetime import datetime
from typing import Optional
from pydantic import BaseModel

class UserBase(BaseModel):
    """Datos públicos de una cuenta, sin la contraseña."""
    username: str
    email: str
    full_name: str
    role: str
    is_active: Optional[bool] = True

class UserCreate(UserBase):
    """Alta de usuario. Agrega la contraseña en claro, que el servidor hashea."""
    password: str

class UserUpdate(BaseModel):
    """Cambios parciales de una cuenta. La contraseña solo se reemplaza si viene informada."""
    full_name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None

class UserLogin(BaseModel):
    """Credenciales del inicio de sesión en JSON."""
    username: str
    password: str

class UserResponse(UserBase):
    """Cuenta ya guardada, con id y fecha de alta, lista para devolverla al cliente."""
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    """Sesión recién abierta: el JWT, el tipo bearer y el usuario autenticado."""
    access_token: str
    token_type: str
    user: UserResponse
