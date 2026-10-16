from datetime import datetime
from typing import Optional
from pydantic import BaseModel

# Datos públicos de una cuenta, sin la contraseña.
class UserBase(BaseModel):
    username: str
    email: str
    full_name: str
    role: str
    is_active: Optional[bool] = True

# Alta de usuario. Agrega la contraseña en claro, que el servidor hashea.
class UserCreate(UserBase):
    password: str

# Cambios parciales de una cuenta. La contraseña solo se reemplaza si viene informada.
class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None

# Credenciales del inicio de sesión en JSON.
class UserLogin(BaseModel):
    username: str
    password: str

# Cuenta ya guardada, con id y fecha de alta, lista para devolverla al cliente.
class UserResponse(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Sesión recién abierta: el JWT, el tipo bearer y el usuario autenticado.
class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse
