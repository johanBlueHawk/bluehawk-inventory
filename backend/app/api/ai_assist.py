"""Ruta que lee una etiqueta con la heurística local o con OpenAI Vision."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.db.database import get_db
from app.db.models import Asset, Category, User
from app.schemas.ai import LabelParseRequest, LabelParseResponse
from app.api.auth import get_current_user
from app.api.label_parser import evidence_contains, extract_mac_address, parse_text_label
from app.core.vision import analyze_equipment, VisionUnavailable

router = APIRouter(prefix="/ai", tags=["ai-assist"])


@router.post("/parse-label", response_model=LabelParseResponse)
def parse_equipment_label(payload: LabelParseRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Lee la etiqueta: sin foto usa la heurística; con foto llama a Vision y exige evidencia legible.
    Devuelve marca, modelo, serie, MAC, categoría y si el alta automática está permitida.
    """
    if not payload.image_data_url:
        return parse_text_label(payload, db)
    categories = db.query(Category).all()
    try:
        detected = analyze_equipment(payload.image_data_url, payload.raw_text, [c.name for c in categories])
    except VisionUnavailable as error:
        fallback = parse_text_label(payload, db)
        fallback.recognition_warning = str(error)
        return fallback

    brand = (detected.brand or "").strip() or None
    model = (detected.model or "").strip() or None
    serial = (detected.serial_number or "").strip().upper() or None
    mac = extract_mac_address("MAC: " + detected.mac_address) if detected.mac_address else None
    category = next((c for c in categories if detected.category_name and c.name.casefold() == detected.category_name.casefold()), None)
    duplicate = None
    if serial:
        duplicate = db.query(Asset).filter(func.upper(func.trim(Asset.serial_number)) == serial).first()
    if not duplicate and mac:
        normalized_mac = func.replace(func.replace(func.replace(func.upper(Asset.mac_address), ":", ""), "-", ""), ".", "")
        duplicate = db.query(Asset).filter(normalized_mac == mac.replace(":", "")).first()
    has_evidence = detected.model_visible and detected.identifier_visible and evidence_contains(detected.label_text, model)
    has_evidence = has_evidence and (evidence_contains(detected.label_text, serial) or evidence_contains(detected.label_text, mac))
    eligible = bool(brand and model and (serial or mac) and category and has_evidence
                    and detected.confidence >= 0.90 and not detected.warning and not duplicate)
    warning = detected.warning
    if not eligible and not warning and not duplicate:
        warning = "Revisa los datos: se requiere modelo e identificador legibles, categoría válida y confianza alta para el registro automático."
    return LabelParseResponse(
        brand=brand, model=model, serial_number=serial, mac_address=mac,
        suggested_category_id=category.id if category else None,
        suggested_category_name=category.name if category else None,
        suggested_name=" ".join(v for v in (brand, model) if v) or None,
        duplicate_warning=f"El equipo ya está registrado: {duplicate.internal_code} ({duplicate.name})." if duplicate else None,
        duplicate_asset_code=duplicate.internal_code if duplicate else None,
        confidence=detected.confidence, recognition_source="openai_vision", recognition_warning=warning,
        auto_register_eligible=eligible,
        raw_extracted_info={"label_text": detected.label_text, "model_visible": detected.model_visible,
                            "identifier_visible": detected.identifier_visible},
    )
