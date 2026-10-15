from typing import Optional, Dict, Any
import base64
import binascii
import re
from pydantic import BaseModel, Field, field_validator

class LabelParseRequest(BaseModel):
    """Texto del código y, si hay, la foto de la etiqueta en data URL."""
    raw_text: str = Field(default="", max_length=10000)
    image_data_url: Optional[str] = Field(default=None, max_length=8_000_100)

    @field_validator("image_data_url")
    @classmethod
    def validate_image(cls, value):
        """Acepta solo JPEG, PNG o WebP en base64, de hasta 6 MB, y comprueba la firma del archivo.
        Devuelve el mismo data URL si es válido.
        """
        if value is None:
            return value
        match = re.fullmatch(r"data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)", value)
        if not match:
            raise ValueError("Envía una foto JPEG, PNG o WebP en base64")
        try:
            image = base64.b64decode(match[2], validate=True)
        except (ValueError, binascii.Error):
            raise ValueError("Imagen base64 inválida")
        signatures = {"jpeg": image.startswith(b"\xff\xd8\xff"), "png": image.startswith(b"\x89PNG\r\n\x1a\n"),
                      "webp": image.startswith(b"RIFF") and image[8:12] == b"WEBP"}
        if not signatures[match[1]] or len(image) > 6_000_000:
            raise ValueError("Foto inválida o mayor de 6 MB")
        return value

class LabelParseResponse(BaseModel):
    """Lectura de la etiqueta: datos sugeridos, confianza, duplicado y si puede darse de alta sola."""
    brand: Optional[str] = None
    model: Optional[str] = None
    serial_number: Optional[str] = None
    mac_address: Optional[str] = None
    suggested_category_id: Optional[int] = None
    suggested_category_name: Optional[str] = None
    suggested_name: Optional[str] = None
    duplicate_warning: Optional[str] = None
    duplicate_asset_code: Optional[str] = None
    confidence: float
    recognition_source: str = "heuristic"
    recognition_warning: Optional[str] = None
    auto_register_eligible: bool = False
    raw_extracted_info: Dict[str, Any] = Field(default_factory=dict)
