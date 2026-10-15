from typing import Optional
from pydantic import BaseModel

class CategoryBase(BaseModel):
    """Nombre, icono y descripción de una categoría."""
    name: str
    icon: Optional[str] = "box"
    description: Optional[str] = None

class CategoryCreate(CategoryBase):
    """Cuerpo para crear una categoría. Hereda los campos de CategoryBase."""
    pass

class CategoryUpdate(BaseModel):
    """Cambios parciales de una categoría. Los campos omitidos no se tocan."""
    name: Optional[str] = None
    icon: Optional[str] = None
    description: Optional[str] = None

class CategoryResponse(CategoryBase):
    """Categoría guardada, con su id."""
    id: int

    class Config:
        from_attributes = True
