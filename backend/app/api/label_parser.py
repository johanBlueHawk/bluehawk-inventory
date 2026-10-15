"""Lectura heurística de etiquetas: MAC, serie, marca y categoría."""
import re
from typing import Optional, Tuple

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.models import Asset, Category
from app.schemas.ai import LabelParseRequest, LabelParseResponse

KNOWN_MODELS = [
    # Ubiquiti UniFi Ecosystem
    {"pattern": r"(?:udm[-\s]?se|dream[-\s]?machine[-\s]?special[-\s]?edition)", "brand": "Ubiquiti", "model": "UniFi Dream Machine Special Edition (UDM-SE)", "category": "Firewalls"},
    {"pattern": r"(?:udm[-\s]?pro|dream[-\s]?machine[-\s]?pro)", "brand": "Ubiquiti", "model": "UniFi Dream Machine Pro (UDM-Pro)", "category": "Firewalls"},
    {"pattern": r"(?:udm|dream[-\s]?machine)", "brand": "Ubiquiti", "model": "UniFi Dream Machine (UDM)", "category": "Firewalls"},
    {"pattern": r"(?:usw[-\s]?pro[-\s]?48[-\s]?poe)", "brand": "Ubiquiti", "model": "UniFi Switch Pro 48 PoE (USW-Pro-48-PoE)", "category": "Switches"},
    {"pattern": r"(?:usw[-\s]?48[-\s]?poe)", "brand": "Ubiquiti", "model": "UniFi Switch 48 PoE (USW-48-PoE)", "category": "Switches"},
    {"pattern": r"(?:usw[-\s]?enterprise[-\s]?8[-\s]?poe|enterprise[-\s]?8[-\s]?poe)", "brand": "Ubiquiti", "model": "UniFi Enterprise 8 PoE", "category": "Switches"},
    {"pattern": r"(?:usw[-\s]?pro[-\s]?24[-\s]?poe)", "brand": "Ubiquiti", "model": "UniFi Switch Pro 24 PoE", "category": "Switches"},
    {"pattern": r"(?:usw[-\s]?lite[-\s]?16[-\s]?poe)", "brand": "Ubiquiti", "model": "UniFi Switch Lite 16 PoE", "category": "Switches"},
    {"pattern": r"(?:usw[-\s]?[a-z0-9\-]+)", "brand": "Ubiquiti", "model": "UniFi Switch", "category": "Switches"},
    {"pattern": r"(?:u6[-\s]?enterprise)", "brand": "Ubiquiti", "model": "UniFi Access Point U6-Enterprise", "category": "Access points"},
    {"pattern": r"(?:u6[-\s]?mesh)", "brand": "Ubiquiti", "model": "UniFi Access Point U6-Mesh", "category": "Access points"},
    {"pattern": r"(?:u6[-\s]?pro)", "brand": "Ubiquiti", "model": "UniFi Access Point U6-Pro", "category": "Access points"},
    {"pattern": r"(?:u6[-\s]?lr)", "brand": "Ubiquiti", "model": "UniFi Access Point U6-LR", "category": "Access points"},
    {"pattern": r"(?:uap[-\s]?[a-z0-9\-]+)", "brand": "Ubiquiti", "model": "UniFi Access Point", "category": "Access points"},
    {"pattern": r"(?:uvc[-\s]?g5[-\s]?pro|g5[-\s]?pro)", "brand": "Ubiquiti", "model": "UniFi Protect G5 Professional 4K", "category": "Cámaras"},
    {"pattern": r"(?:uvc[-\s]?g5[-\s]?dome|g5[-\s]?dome)", "brand": "Ubiquiti", "model": "UniFi Protect G5 Dome 2K", "category": "Cámaras"},
    {"pattern": r"(?:uvc[-\s]?g5[-\s]?bullet|g5[-\s]?bullet)", "brand": "Ubiquiti", "model": "UniFi Protect G5 Bullet", "category": "Cámaras"},
    {"pattern": r"(?:uvc[-\s]?ai[-\s]?360|ai[-\s]?360)", "brand": "Ubiquiti", "model": "UniFi Protect AI 360", "category": "Cámaras"},
    {"pattern": r"(?:ua[-\s]?g2[-\s]?pro|access[-\s]?reader[-\s]?g2[-\s]?pro)", "brand": "Ubiquiti", "model": "UniFi Access Reader G2 Pro", "category": "Otros"},
    {"pattern": r"(?:ua[-\s]?lock[-\s]?magnetic|magnetic[-\s]?lock)", "brand": "Ubiquiti", "model": "UniFi Access Magnetic Lock", "category": "Otros"},
    {"pattern": r"(?:ua[-\s]?hub|access[-\s]?hub)", "brand": "Ubiquiti", "model": "UniFi Access Hub", "category": "Otros"},
    {"pattern": r"(?:ut[-\s]?touch[-\s]?max|talk[-\s]?touch[-\s]?max)", "brand": "Ubiquiti", "model": "UniFi Talk Touch Max", "category": "Teléfonos"},
    
    # Cisco
    {"pattern": r"(?:catalyst[-\s]?9300|c9300[-\s]?[a-z0-9\-]+)", "brand": "Cisco", "model": "Catalyst 9300", "category": "Switches"},
    {"pattern": r"(?:catalyst[-\s]?2960[a-z0-9\-]*|c2960[-\s]?[a-z0-9\-]+)", "brand": "Cisco", "model": "Catalyst 2960", "category": "Switches"},
    {"pattern": r"(?:catalyst[-\s]?3850|catalyst[-\s]?3650)", "brand": "Cisco", "model": "Catalyst Switch", "category": "Switches"},
    {"pattern": r"(?:catalyst)", "brand": "Cisco", "model": "Catalyst Switch", "category": "Switches"},
    {"pattern": r"(?:isr[-\s]?4331|isr[-\s]?4321|cisco[-\s]?isr)", "brand": "Cisco", "model": "Integrated Services Router (ISR)", "category": "Firewalls"},
    {"pattern": r"(?:meraki[-\s]?mr[0-9]+)", "brand": "Cisco Meraki", "model": "Meraki Wireless AP", "category": "Access points"},
    {"pattern": r"(?:meraki[-\s]?ms[0-9]+)", "brand": "Cisco Meraki", "model": "Meraki Switch", "category": "Switches"},
    {"pattern": r"(?:meraki[-\s]?mx[0-9]+)", "brand": "Cisco Meraki", "model": "Meraki Security Appliance", "category": "Firewalls"},

    # Dell
    {"pattern": r"(?:poweredge[-\s]?r740|r740xd?)", "brand": "Dell", "model": "PowerEdge R740", "category": "Servidores"},
    {"pattern": r"(?:poweredge[-\s]?r730|r730xd?)", "brand": "Dell", "model": "PowerEdge R730", "category": "Servidores"},
    {"pattern": r"(?:poweredge[-\s]?r640|r640)", "brand": "Dell", "model": "PowerEdge R640", "category": "Servidores"},
    {"pattern": r"(?:poweredge[-\s]?r[0-9]{3}[a-z]*)", "brand": "Dell", "model": "PowerEdge Rack Server", "category": "Servidores"},
    {"pattern": r"(?:optiplex[-\s]?[0-9]{3,4})", "brand": "Dell", "model": "OptiPlex", "category": "Computadoras"},
    {"pattern": r"(?:latitude[-\s]?[0-9]{3,4})", "brand": "Dell", "model": "Latitude", "category": "Laptops"},

    # Grandstream
    {"pattern": r"(?:gxp[-\s]?2170)", "brand": "Grandstream", "model": "GXP2170 IP Phone", "category": "Teléfonos"},
    {"pattern": r"(?:gxp[-\s]?2160)", "brand": "Grandstream", "model": "GXP2160 IP Phone", "category": "Teléfonos"},
    {"pattern": r"(?:grp[-\s]?2615|grp[-\s]?2616)", "brand": "Grandstream", "model": "GRP Carrier-Grade IP Phone", "category": "Teléfonos"},
    {"pattern": r"(?:wp[-\s]?820)", "brand": "Grandstream", "model": "WP820 WiFi Phone", "category": "Teléfonos"},
    {"pattern": r"(?:ht[-\s]?801|ht[-\s]?802)", "brand": "Grandstream", "model": "HT HandyTone ATA", "category": "Teléfonos"},
    {"pattern": r"(?:ucm[-\s]?[0-9]{4})", "brand": "Grandstream", "model": "UCM IP PBX Appliance", "category": "Teléfonos"},

    # Fortinet
    {"pattern": r"(?:fortigate[-\s]?60f|fg[-\s]?60f)", "brand": "Fortinet", "model": "FortiGate 60F", "category": "Firewalls"},
    {"pattern": r"(?:fortigate[-\s]?100f|fg[-\s]?100f)", "brand": "Fortinet", "model": "FortiGate 100F", "category": "Firewalls"},
    {"pattern": r"(?:fortigate[-\s]?40f|fg[-\s]?40f)", "brand": "Fortinet", "model": "FortiGate 40F", "category": "Firewalls"},
    {"pattern": r"(?:fortiswitch[-\s]?[a-z0-9\-]+)", "brand": "Fortinet", "model": "FortiSwitch", "category": "Switches"},
    {"pattern": r"(?:fortiap[-\s]?[a-z0-9\-]+)", "brand": "Fortinet", "model": "FortiAP", "category": "Access points"},

    # HP / Aruba
    {"pattern": r"(?:proliant[-\s]?dl[0-9]{3})", "brand": "HPE", "model": "ProLiant Server", "category": "Servidores"},
    {"pattern": r"(?:aruba[-\s]?cx|aruba[-\s]?[0-9]{4})", "brand": "Aruba", "model": "Aruba Switch", "category": "Switches"},
    {"pattern": r"(?:aruba[-\s]?ap)", "brand": "Aruba", "model": "Aruba Wireless AP", "category": "Access points"},

    # Hikvision / Dahua
    {"pattern": r"(?:ds[-\s]?2cd[0-9a-z\-]+)", "brand": "Hikvision", "model": "Cámara IP Hikvision", "category": "Cámaras"},
    {"pattern": r"(?:hikvision)", "brand": "Hikvision", "model": "Cámara Hikvision", "category": "Cámaras"},
    {"pattern": r"(?:dahua)", "brand": "Dahua", "model": "Cámara Dahua", "category": "Cámaras"},

    # APC
    {"pattern": r"(?:smart[-\s]?ups|smt[0-9]{3,4}|smx[0-9]{3,4})", "brand": "APC", "model": "Smart-UPS", "category": "UPS"},

    # MikroTik
    {"pattern": r"(?:cloud[-\s]?router[-\s]?switch|crs[0-9]{3}[a-z0-9\-]*)", "brand": "MikroTik", "model": "Cloud Router Switch", "category": "Switches"},
    {"pattern": r"(?:routerboard|ccr[0-9]{4}[a-z0-9\-]*)", "brand": "MikroTik", "model": "Cloud Core Router", "category": "Firewalls"},

    # Fluke
    {"pattern": r"(?:linkiq|microscanner)", "brand": "Fluke Networks", "model": "Certificador / Comprobador de Cable", "category": "Herramientas"}
]

def extract_mac_address(text: str) -> Optional[str]:
    """Busca una MAC en formato con separadores, Cisco o doce hexadecimales.
    Devuelve la MAC en mayúsculas separada por dos puntos, o None.
    """
    # 1. Standard colon or hyphen separated MAC: 00:1A:2B:3C:4D:5E or 00-1A-2B-3C-4D-5E
    match = re.search(r"\b([0-9A-Fa-f]{2}[:-][0-9A-Fa-f]{2}[:-][0-9A-Fa-f]{2}[:-][0-9A-Fa-f]{2}[:-][0-9A-Fa-f]{2}[:-][0-9A-Fa-f]{2})\b", text)
    if match:
        return match.group(1).replace("-", ":").upper()

    # 2. Cisco dot format: 0012.7f34.56ab
    cisco_match = re.search(r"\b([0-9A-Fa-f]{4}\.[0-9A-Fa-f]{4}\.[0-9A-Fa-f]{4})\b", text)
    if cisco_match:
        raw = cisco_match.group(1).replace(".", "").upper()
        return ":".join(raw[i:i+2] for i in range(0, 12, 2))

    # 3. Explicit MAC label with 12 consecutive hex chars: MAC: 245A4C112233
    label_match = re.search(r"(?i)\b(?:MAC(?:\s*(?:ID|Address))?|ETH\s*MAC|LAN\s*MAC)[\s:=#]*([0-9A-Fa-f]{12})\b", text)
    if label_match:
        raw = label_match.group(1).upper()
        return ":".join(raw[i:i+2] for i in range(0, 12, 2))

    return None

def extract_serial_number(text: str, detected_mac: Optional[str] = None) -> Optional[str]:
    """Busca un número de serie junto a etiquetas S/N, Service Tag o formatos Dell, Cisco y Ubiquiti.
    Devuelve el serial en mayúsculas, o None si no hay uno identificable.
    """
    # 1. Look for explicit S/N labels
    patterns = [
        r"(?i)(?:S/N|SN|Serial\s*(?:Number|No\.?|#)?|Service\s*Tag|ST)[\s:=#]+([A-Za-z0-9\-_]{5,26})\b",
        r"(?i)\b(?:Serial)[\s:=#]+([A-Za-z0-9\-_]{5,26})\b",
    ]
    for pat in patterns:
        m = re.search(pat, text)
        if m:
            val = m.group(1).strip().upper()
            # If the detected serial is not just the MAC
            return val

    # 2. Dell Service Tag: exactly 7 alphanumeric chars, commonly near Dell or Service Tag
    dell_match = re.search(r"(?i)\b(?:Service\s*Tag|ST)[\s:=#]*([A-Z0-9]{7})\b", text)
    if dell_match:
        return dell_match.group(1).upper()

    # 3. Cisco serial format: 11 characters, begins with 3 letters like FCW, FOC, CAT, JAE
    cisco_sn = re.search(r"\b([A-Z]{3}\d{4}[A-Z0-9]{4})\b", text)
    if cisco_sn:
        return cisco_sn.group(1).upper()

    # 4. Ubiquiti serial (often 12-char hex or 16-char alphanumeric):
    # E.g. 245A4C112233 or 68D79A2B3C4D
    ubnt_sn = re.search(r"(?i)\b(?:SN|S/N)[\s:=#]*([0-9A-F]{12,16})\b", text)
    if ubnt_sn:
        return ubnt_sn.group(1).upper()

    return None

def detect_hardware_profile(text: str) -> Tuple[Optional[str], Optional[str], Optional[str]]:
    """Compara el texto con el catálogo de modelos y, si no hay modelo, con marcas y categorías amplias.
    Devuelve marca, modelo y categoría sugerida; el modelo puede ser None.
    """
    lower_text = text.lower()
    
    # Check known models catalog
    for item in KNOWN_MODELS:
        if re.search(r"\b" + item["pattern"] + r"\b", lower_text):
            return item["brand"], item["model"], item["category"]

    # If no specific model matched, check broad brand patterns
    brands = [
        ("Ubiquiti", r"\b(?:ubiquiti|unifi|ubnt)\b"),
        ("Cisco", r"\b(?:cisco|meraki|catalyst)\b"),
        ("Dell", r"\b(?:dell|poweredge|optiplex|latitude)\b"),
        ("Grandstream", r"\b(?:grandstream)\b"),
        ("Fortinet", r"\b(?:fortinet|fortigate|fortiswitch)\b"),
        ("HPE", r"\b(?:hpe|hewlett|aruba|proliant)\b"),
        ("Hikvision", r"\b(?:hikvision)\b"),
        ("MikroTik", r"\b(?:mikrotik|routerboard)\b"),
        ("APC", r"\b(?:apc|schneider)\b"),
        ("Fluke Networks", r"\b(?:fluke)\b")
    ]
    detected_brand = None
    for brand_name, pat in brands:
        if re.search(pat, lower_text):
            detected_brand = brand_name
            break

    # Broad category keywords
    cat_keywords = [
        ("Switches", r"\b(?:switch|sw)\b"),
        ("Firewalls", r"\b(?:router|firewall|gateway|security appliance)\b"),
        ("Access points", r"\b(?:access point|ap|wifi|wireless)\b"),
        ("Cámaras", r"\b(?:camera|cámara|ip camera|surveillance)\b"),
        ("NVRs", r"\b(?:nvr|dvr|recorder)\b"),
        ("Servidores", r"\b(?:server|servidor|blade)\b"),
        ("Teléfonos", r"\b(?:phone|teléfono|voip|sip)\b"),
        ("UPS", r"\b(?:ups|battery|batería|pdu)\b"),
        ("Computadoras", r"\b(?:desktop|workstation|pc)\b"),
        ("Laptops", r"\b(?:laptop|notebook)\b"),
    ]
    detected_category = None
    for cat_name, pat in cat_keywords:
        if re.search(pat, lower_text):
            detected_category = cat_name
            break

    return detected_brand, None, detected_category

def parse_text_label(payload: LabelParseRequest, db: Session):
    """Interpreta el texto de una etiqueta y cruza serie y MAC con el inventario.
    Devuelve la ficha sugerida, la confianza y un aviso si el equipo ya existe.
    """
    text = payload.raw_text.strip()
    if not text:
        return LabelParseResponse(
            confidence=0.0,
            raw_extracted_info={"message": "Texto vacío"}
        )

    # 1. Extract MAC address
    mac = extract_mac_address(text)

    # 2. Extract Serial Number
    serial = extract_serial_number(text, detected_mac=mac)

    # 3. Detect Brand, Model & Category
    brand, model, category_name = detect_hardware_profile(text)

    # 4. Match Category in Database
    suggested_cat_id = None
    suggested_cat_name = None
    if category_name:
        db_cat = db.query(Category).filter(Category.name.ilike(f"%{category_name}%")).first()
        if db_cat:
            suggested_cat_id = db_cat.id
            suggested_cat_name = db_cat.name
    
    # If no category matched, try fallback
    if not suggested_cat_id and brand:
        if brand == "Ubiquiti":
            default_cat = db.query(Category).filter(Category.name.ilike("%Switch%")).first()
            if default_cat:
                suggested_cat_id = default_cat.id
                suggested_cat_name = default_cat.name

    # 5. Build Suggested Name
    suggested_name = None
    if brand and model:
        suggested_name = f"{brand} {model}"
    elif brand and suggested_cat_name:
        suggested_name = f"{brand} {suggested_cat_name}"
    elif model:
        suggested_name = model

    # 6. Check for duplicate Serial Number or MAC in Database
    dup_warning = None
    dup_code = None

    if serial:
        dup_asset = db.query(Asset).filter(func.upper(func.trim(Asset.serial_number)) == serial.strip().upper()).first()
        if dup_asset:
            dup_warning = f"¡Atención! El número de serie '{serial}' ya está registrado en el inventario: {dup_asset.internal_code} ({dup_asset.name})."
            dup_code = dup_asset.internal_code

    if not dup_warning and mac:
        dup_mac_asset = db.query(Asset).filter(Asset.mac_address == mac).first()
        if dup_mac_asset:
            dup_warning = f"¡Atención! La dirección MAC '{mac}' ya está registrada en el inventario: {dup_mac_asset.internal_code} ({dup_mac_asset.name})."
            dup_code = dup_mac_asset.internal_code

    # 7. Calculate Confidence Score (0.0 to 1.0)
    score = 0.1
    if serial: score += 0.35
    if mac: score += 0.20
    if brand: score += 0.25
    if model: score += 0.15
    if suggested_cat_id: score += 0.10
    confidence = min(round(score, 2), 1.0)

    return LabelParseResponse(
        brand=brand,
        model=model,
        serial_number=serial,
        mac_address=mac,
        suggested_category_id=suggested_cat_id,
        suggested_category_name=suggested_cat_name,
        suggested_name=suggested_name,
        duplicate_warning=dup_warning,
        duplicate_asset_code=dup_code,
        confidence=confidence,
        raw_extracted_info={
            "detected_mac": mac,
            "detected_serial": serial,
            "detected_brand": brand,
            "detected_model": model,
            "detected_category": category_name
        }
    )


def evidence_contains(text: str, value: Optional[str]) -> bool:
    """Comprueba si el valor aparece en el texto de la etiqueta, ignorando puntuación y espacios.
    Devuelve True solo cuando el valor normalizado está contenido en el texto.
    """
    clean = lambda v: re.sub(r"[^A-Z0-9]", "", v.upper())
    return bool(value and clean(value) and clean(value) in clean(text))

