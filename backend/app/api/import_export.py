import csv
import io
from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Response, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import Asset, Category, Location, AuditLog, User, UserRole, AssetStatus
from app.api.auth import get_current_user, get_current_user_from_token_or_query
from app.api.asset_codes import generate_internal_code

router = APIRouter(prefix="/data", tags=["import-export"])

@router.get("/export/csv")
def export_assets_csv(
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user_from_token_or_query)
):
    """Exporta el inventario a CSV con BOM para que Excel respete los acentos.
    Devuelve el archivo para descargar.
    """
    assets = db.query(Asset).order_by(Asset.internal_code.asc()).all()

    output = io.StringIO()
    # Write UTF-8 BOM for Excel compatibility
    output.write('\ufeff')
    writer = csv.writer(output, delimiter=',', quoting=csv.QUOTE_MINIMAL)

    # Headers in Spanish
    writer.writerow([
        "Codigo Interno",
        "Nombre",
        "Categoria",
        "Marca",
        "Modelo",
        "Numero de Serie",
        "Direccion MAC",
        "Ubicacion",
        "Estado",
        "Asignado A",
        "Fecha de Compra",
        "Vencimiento Garantia",
        "Proveedor",
        "Notas",
        "Fecha de Registro"
    ])

    for a in assets:
        writer.writerow([
            a.internal_code,
            a.name,
            a.category.name if a.category else "",
            a.brand or "",
            a.model or "",
            a.serial_number or "",
            a.mac_address or "",
            a.location.full_path if a.location else "",
            a.status or "",
            a.assigned_to or "",
            a.purchase_date or "",
            a.warranty_expiry or "",
            a.supplier or "",
            (a.notes or "").replace("\n", " "),
            a.created_at.strftime("%Y-%m-%d %H:%M") if a.created_at else ""
        ])

    csv_content = output.getvalue()
    filename = f"bluehawk_inventory_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"

    return Response(
        content=csv_content,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )

@router.post("/import/csv")
async def import_assets_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Importa filas de un CSV, omite series repetidas y asigna un código interno a cada alta.
    Devuelve cuántos se crearon, cuántos se omitieron y hasta cinco errores.
    """
    if current_user.role not in [UserRole.ADMIN.value, UserRole.ENCARGADO.value]:
        raise HTTPException(status_code=403, detail="Permiso denegado para importar datos masivos")

    content = await file.read()
    try:
        text = content.decode('utf-8-sig')
    except UnicodeDecodeError:
        try:
            text = content.decode('latin-1')
        except Exception:
            raise HTTPException(status_code=400, detail="Codificación de archivo no soportada. Use UTF-8.")

    f = io.StringIO(text)
    reader = csv.reader(f)
    rows = list(reader)
    if not rows:
        raise HTTPException(status_code=400, detail="El archivo CSV está vacío")

    header = [h.strip().lower() for h in rows[0]]
    
    # Map column indexes
    def get_col(names):
        """Localiza la primera columna cuyo encabezado contiene alguno de los nombres.
        Devuelve el índice, o -1 si ninguna coincide.
        """
        for n in names:
            for idx, h in enumerate(header):
                if n in h:
                    return idx
        return -1

    idx_name = get_col(["nombre", "name", "articulo", "item"])
    idx_cat = get_col(["categoria", "category"])
    idx_brand = get_col(["marca", "brand"])
    idx_model = get_col(["modelo", "model"])
    idx_serial = get_col(["serial", "serie"])
    idx_mac = get_col(["mac"])
    idx_loc = get_col(["ubicacion", "location"])
    idx_status = get_col(["estado", "status"])
    idx_assigned = get_col(["asignado", "assigned", "responsable"])
    idx_notes = get_col(["notas", "observaciones", "notes"])

    if idx_name == -1:
        raise HTTPException(status_code=400, detail="El CSV debe contener al menos una columna 'Nombre'")

    # Load cache
    categories = {c.name.lower(): c.id for c in db.query(Category).all()}
    default_cat_id = list(categories.values())[0] if categories else 1
    
    locations = {l.full_path.lower(): l.id for l in db.query(Location).all()}
    default_loc_id = list(locations.values())[0] if locations else 1

    imported_count = 0
    skipped_duplicates = 0
    errors = []

    for row_idx, row in enumerate(rows[1:], start=2):
        if not row or not any(row):
            continue
        try:
            name = row[idx_name].strip()
            if not name:
                continue

            serial = row[idx_serial].strip() if idx_serial != -1 and len(row) > idx_serial else None
            # Check duplicate serial
            if serial:
                if db.query(Asset).filter(Asset.serial_number == serial).first():
                    skipped_duplicates += 1
                    continue

            # Category
            cat_id = default_cat_id
            if idx_cat != -1 and len(row) > idx_cat and row[idx_cat].strip():
                c_name = row[idx_cat].strip().lower()
                if c_name in categories:
                    cat_id = categories[c_name]

            # Location
            loc_id = default_loc_id
            if idx_loc != -1 and len(row) > idx_loc and row[idx_loc].strip():
                l_name = row[idx_loc].strip().lower()
                for full_p, lid in locations.items():
                    if l_name in full_p:
                        loc_id = lid
                        break

            status_val = AssetStatus.ACTIVO.value
            if idx_status != -1 and len(row) > idx_status and row[idx_status].strip():
                s_in = row[idx_status].strip()
                for st in AssetStatus:
                    if s_in.lower() == st.value.lower():
                        status_val = st.value
                        break

            internal_code = generate_internal_code(db)

            brand = row[idx_brand].strip() if idx_brand != -1 and len(row) > idx_brand else None
            model = row[idx_model].strip() if idx_model != -1 and len(row) > idx_model else None
            mac = row[idx_mac].strip() if idx_mac != -1 and len(row) > idx_mac else None
            assigned = row[idx_assigned].strip() if idx_assigned != -1 and len(row) > idx_assigned else None
            notes = row[idx_notes].strip() if idx_notes != -1 and len(row) > idx_notes else None

            new_asset = Asset(
                internal_code=internal_code,
                name=name,
                category_id=cat_id,
                brand=brand,
                model=model,
                serial_number=serial,
                mac_address=mac,
                location_id=loc_id,
                status=status_val,
                assigned_to=assigned,
                notes=notes,
                created_by_id=current_user.id
            )
            db.add(new_asset)
            db.commit()
            db.refresh(new_asset)

            db.add(AuditLog(
                asset_id=new_asset.id,
                user_id=current_user.id,
                user_name=current_user.full_name,
                action="CREATE",
                field_name="Importación CSV",
                old_value=None,
                new_value=f"Importado mediante archivo {file.filename}",
                created_at=datetime.now(timezone.utc)
            ))
            db.commit()
            imported_count += 1
        except Exception as e:
            errors.append(f"Fila {row_idx}: {str(e)}")

    return {
        "message": f"Importación completada: {imported_count} artículos creados.",
        "imported_count": imported_count,
        "skipped_duplicates": skipped_duplicates,
        "errors": errors[:5]
    }

@router.post("/clean-demo-assets")
def clean_demo_assets(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Borra los artículos cuyo nombre empieza por [DEMO].
    Devuelve cuántos se eliminaron. Solo un administrador.
    """
    if current_user.role != UserRole.ADMIN.value:
        raise HTTPException(status_code=403, detail="Solo el Administrador puede limpiar los datos de prueba")

    demo_assets = db.query(Asset).filter(Asset.name.like("[DEMO]%")).all()
    count = len(demo_assets)
    for a in demo_assets:
        db.delete(a)
    db.commit()

    return {
        "message": f"Se han eliminado {count} equipos de prueba [DEMO]. La base de datos está lista para equipos reales.",
        "deleted_count": count
    }

@router.post("/restore-demo-assets")
def restore_demo_assets(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Vuelve a insertar el catálogo y los equipos de demostración que falten.
    Devuelve un mensaje de confirmación. Solo un administrador.
    """
    if current_user.role != UserRole.ADMIN.value:
        raise HTTPException(status_code=403, detail="Solo el Administrador puede restaurar los datos de prueba")

    from app.db.seed_demo import seed_database
    seed_database()

    return {
        "message": "Equipos de prueba y catálogo demo restaurados exitosamente."
    }

