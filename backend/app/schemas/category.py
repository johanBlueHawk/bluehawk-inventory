from typing import Optional
from pydantic import BaseModel

# Nombre, icono y descripción de una categoría.
class CategoryBase(BaseModel):
    name: str
    icon: Optional[str] = "box"
    description: Optional[str] = None

# Cuerpo para crear una categoría. Hereda los campos de CategoryBase.
class CategoryCreate(CategoryBase):
    pass

# Cambios parciales de una categoría. Los campos omitidos no se tocan.
class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    icon: Optional[str] = None
    description: Optional[str] = None

# Categoría guardada, con su id.
class CategoryResponse(CategoryBase):
    id: int

    class Config:
        from_attributes = True
