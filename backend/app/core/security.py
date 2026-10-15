import hashlib
import hmac
import os
import jwt
from datetime import datetime, timedelta, timezone
from typing import Any, Union
from app.core.config import settings

def get_password_hash(password: str) -> str:
    """Genera un hash PBKDF2-SHA256 con sal aleatoria.
    Devuelve la cadena sal$hash para guardarla en la cuenta.
    """
    salt = os.urandom(16).hex()
    key = hashlib.pbkdf2_hmac(
        'sha256',
        password.encode('utf-8'),
        salt.encode('utf-8'),
        100000
    )
    return f"{salt}${key.hex()}"

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Compara la contraseña con el hash guardado en tiempo constante.
    Devuelve True si coinciden y False si el formato es inválido o no coincide.
    """
    try:
        salt, key_hex = hashed_password.split('$')
        new_key = hashlib.pbkdf2_hmac(
            'sha256',
            plain_password.encode('utf-8'),
            salt.encode('utf-8'),
            100000
        )
        return hmac.compare_digest(new_key.hex(), key_hex)
    except Exception:
        return False

def create_access_token(subject: Union[str, Any], expires_delta: timedelta = None) -> str:
    """Firma un JWT con el usuario en sub y la caducidad configurada.
    Devuelve el token codificado.
    """
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode = {"exp": expire, "sub": str(subject)}
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt
