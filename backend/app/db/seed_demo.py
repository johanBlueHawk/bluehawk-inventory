from datetime import datetime, timezone
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.db.database import SessionLocal, engine, Base
from app.db.models import User, Category, Location, Asset, AssetPhoto, AuditLog, UserRole, AssetStatus
from app.core.security import get_password_hash

def seed_database():
    """Inserta usuarios, categorías, ubicaciones y equipos de demostración solo si todavía no existen.
    No devuelve valor. En PostgreSQL toma un candado para que varios workers no dupliquen filas.
    """
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()

    # Gunicorn starts multiple workers, and each worker runs FastAPI's startup
    # hook. Serialize PostgreSQL seeding so workers cannot insert the same demo
    # rows concurrently on a fresh database.
    postgres_seed_lock = engine.dialect.name == "postgresql"
    if postgres_seed_lock:
        db.execute(text("SELECT pg_advisory_lock(2147483647)"))

    # 1. Seed Users if not existing
    if db.query(User).count() == 0:
        users = [
            User(
                username="admin",
                email="admin@bluehawk.tech",
                hashed_password=get_password_hash("admin123"),
                full_name="Johan Vasquez",
                role=UserRole.ADMIN.value,
                is_active=True
            ),
            User(
                username="wirton",
                email="wirton@bluehawk.tech",
                hashed_password=get_password_hash("wirton123"),
                full_name="Wirton Baez",
                role=UserRole.ADMIN.value,
                is_active=True
            ),
            User(
                username="danilo",
                email="danilo@bluehawk.tech",
                hashed_password=get_password_hash("danilo123"),
                full_name="Danilo Baez",
                role=UserRole.ADMIN.value,
                is_active=True
            ),
            User(
                username="tecnico",
                email="tecnico@bluehawk.tech",
                hashed_password=get_password_hash("tecnico123"),
                full_name="Carlos Técnico de Campo",
                role=UserRole.TECNICO.value,
                is_active=True
            ),
            User(
                username="encargado",
                email="encargado@bluehawk.tech",
                hashed_password=get_password_hash("encargado123"),
                full_name="Laura Encargada de Inventario",
                role=UserRole.ENCARGADO.value,
                is_active=True
            ),
            User(
                username="consulta",
                email="consulta@bluehawk.tech",
                hashed_password=get_password_hash("consulta123"),
                full_name="Auditor Consulta",
                role=UserRole.CONSULTA.value,
                is_active=True
            ),
        ]
        db.add_all(users)
        db.commit()
        print("Users seeded.")

    # 2. Seed Categories
    category_names = [
        ("Computadoras", "desktop", "Equipos de escritorio y workstations"),
        ("Laptops", "laptop", "Equipos portátiles para técnicos y personal"),
        ("Monitores", "monitor", "Pantallas y monitores de servicio"),
        ("Servidores", "server", "Servidores rackeables y de torre"),
        ("Switches", "network", "Switches capa 2 y 3, PoE y agregación"),
        ("Access points", "wifi", "Puntos de acceso inalámbrico"),
        ("Firewalls", "shield", "Dispositivos de seguridad perimetral"),
        ("Cámaras", "camera", "Cámaras IP y de videovigilancia"),
        ("NVRs", "hard-drive", "Grabadores de video en red"),
        ("UPS", "battery-charging", "Sistemas de alimentación ininterrumpida"),
        ("Impresoras", "printer", "Impresoras y equipos multifunción"),
        ("Teléfonos", "phone", "Teléfonos IP y terminales VoIP"),
        ("Herramientas", "wrench", "Herramientas de diagnóstico, fibra y redes"),
        ("Repuestos", "cpu", "Módulos SFP, discos, fuentes de poder y cables"),
        ("Mobiliario", "layout", "Racks, gabinetes, escritorios y consolas"),
        ("Otros", "more-horizontal", "Otros insumos y equipos del edificio"),
    ]

    for name, icon, desc in category_names:
        if not db.query(Category).filter(Category.name == name).first():
            db.add(Category(name=name, icon=icon, description=desc))
    db.commit()
    print("Categories seeded.")

    # 3. Seed Locations (Hierarchical structure)
    locations_data = [
        ("Blue Hawk", "Piso 2", "Sala de servidores", "Rack 01", "Switch principal", "Blue Hawk > Piso 2 > Sala de servidores > Rack 01 > Switch principal"),
        ("Blue Hawk", "Piso 2", "Sala de servidores", "Rack 01", "U12", "Blue Hawk > Piso 2 > Sala de servidores > Rack 01 > U12"),
        ("Blue Hawk", "Piso 2", "Sala de servidores", "Rack 02", "U24", "Blue Hawk > Piso 2 > Sala de servidores > Rack 02 > U24"),
        ("Blue Hawk", "Piso 1", "Almacén Central", "Estante A", "Caja 01", "Blue Hawk > Piso 1 > Almacén Central > Estante A > Caja 01"),
        ("Blue Hawk", "Piso 1", "Almacén Central", "Estante B", "Repuestos", "Blue Hawk > Piso 1 > Almacén Central > Estante B > Repuestos"),
        ("Blue Hawk", "Piso 1", "Pasillo Central", "Techo", "AP-01", "Blue Hawk > Piso 1 > Pasillo Central > Techo > AP-01"),
        ("Blue Hawk", "Piso 1", "Recepción", "Mostrador", "Área común", "Blue Hawk > Piso 1 > Recepción > Mostrador"),
        ("Blue Hawk", "Piso 3", "Oficina de TI", "Escritorio 04", "Estación Técnica", "Blue Hawk > Piso 3 > Oficina de TI > Escritorio 04"),
        ("Blue Hawk", "Piso 3", "Sala de Juntas", "Mesa Principal", "Videoconferencia", "Blue Hawk > Piso 3 > Sala de Juntas > Mesa Principal"),
        ("Blue Hawk", "Sótano", "Cuarto Eléctrico", "Muro Norte", "Tablero Secundario", "Blue Hawk > Sótano > Cuarto Eléctrico > Muro Norte"),
    ]

    for bldg, floor, room, rack, box, path in locations_data:
        if not db.query(Location).filter(Location.full_path == path).first():
            db.add(Location(
                building=bldg,
                floor=floor,
                room_or_office=room,
                rack_or_shelf=rack,
                box_or_area=box,
                full_path=path
            ))
    db.commit()
    print("Locations seeded.")

    # 4. Seed Demo Assets
    if db.query(Asset).count() == 0:
        cat_switches = db.query(Category).filter(Category.name == "Switches").first().id
        cat_servers = db.query(Category).filter(Category.name == "Servidores").first().id
        cat_ap = db.query(Category).filter(Category.name == "Access points").first().id
        cat_laptops = db.query(Category).filter(Category.name == "Laptops").first().id
        cat_firewalls = db.query(Category).filter(Category.name == "Firewalls").first().id
        cat_cameras = db.query(Category).filter(Category.name == "Cámaras").first().id
        cat_monitors = db.query(Category).filter(Category.name == "Monitores").first().id
        cat_ups = db.query(Category).filter(Category.name == "UPS").first().id
        cat_nvrs = db.query(Category).filter(Category.name == "NVRs").first().id
        cat_tools = db.query(Category).filter(Category.name == "Herramientas").first().id
        cat_phones = db.query(Category).filter(Category.name == "Teléfonos").first().id
        cat_other = db.query(Category).filter(Category.name == "Otros").first().id

        locs = {loc.full_path: loc.id for loc in db.query(Location).all()}
        admin_user = db.query(User).filter(User.username == "admin").first()

        demo_assets = [
            Asset(
                internal_code="BH-2026-0001",
                name="[DEMO] Switch Cisco Catalyst 9300 48P",
                description="Switch principal de distribución del edificio con 48 puertos Gigabit PoE+ y uplinks 10G SFP+.",
                category_id=cat_switches,
                brand="Cisco",
                model="Catalyst C9300-48P",
                serial_number="FCW2340L0AB",
                mac_address="70:69:5A:11:22:33",
                location_id=locs["Blue Hawk > Piso 2 > Sala de servidores > Rack 01 > Switch principal"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Infraestructura Red",
                purchase_date="2024-03-15",
                warranty_expiry="2027-03-15",
                supplier="Cisco Systems Latam",
                notes="Firmware IOS-XE 17.9.4a verificado.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0002",
                name="[DEMO] Servidor Dell PowerEdge R750",
                description="Servidor de virtualización Proxmox de 2 sockets Intel Xeon Gold, 256GB RAM y arreglo NVMe.",
                category_id=cat_servers,
                brand="Dell Technologies",
                model="PowerEdge R750",
                serial_number="8J2KL93",
                mac_address="28:F1:0E:44:55:66",
                location_id=locs["Blue Hawk > Piso 2 > Sala de servidores > Rack 01 > U12"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Virtualización y Cómputo",
                purchase_date="2024-05-10",
                warranty_expiry="2027-05-10",
                supplier="Dell Premier",
                notes="Monitoreo iDRAC configurado en VLAN de gestión.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0003",
                name="[DEMO] Access Point UniFi U6-Pro",
                description="Punto de acceso Wi-Fi 6 de alto rendimiento para cobertura de planta baja y pasillo principal.",
                category_id=cat_ap,
                brand="Ubiquiti Networks",
                model="UniFi U6-Pro",
                serial_number="602232AA44BB",
                mac_address="60:22:32:AA:44:BB",
                location_id=locs["Blue Hawk > Piso 1 > Pasillo Central > Techo > AP-01"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Red Inalámbrica Blue Hawk",
                purchase_date="2024-01-20",
                warranty_expiry="2025-01-20",
                supplier="Ubiquiti Direct",
                notes="Alimentado por PoE desde Switch Cisco U1.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0004",
                name="[DEMO] Laptop Lenovo ThinkPad T14 Gen 4",
                description="Laptop asignada para diagnóstico y trabajo de campo del técnico de TI.",
                category_id=cat_laptops,
                brand="Lenovo",
                model="ThinkPad T14 Gen 4",
                serial_number="PF49X1K8",
                mac_address="9C:2D:CD:88:99:AA",
                location_id=locs["Blue Hawk > Piso 3 > Oficina de TI > Escritorio 04"],
                status=AssetStatus.ASIGNADO.value,
                assigned_to="Carlos Técnico de Campo",
                purchase_date="2024-08-01",
                warranty_expiry="2027-08-01",
                supplier="Lenovo Corporate",
                notes="Cifrado BitLocker activo.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0005",
                name="[DEMO] Firewall Fortinet FortiGate 100F",
                description="Appliance de seguridad perimetral, inspección SSL y terminador de VPN IPsec para el edificio.",
                category_id=cat_firewalls,
                brand="Fortinet",
                model="FortiGate 100F",
                serial_number="FGT100FT21008899",
                mac_address="00:09:0F:AB:CD:EF",
                location_id=locs["Blue Hawk > Piso 2 > Sala de servidores > Rack 01 > Switch principal"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Seguridad Perimetral",
                purchase_date="2024-02-14",
                warranty_expiry="2027-02-14",
                supplier="Fortinet Partner",
                notes="FortiOS 7.2.7 LTS.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0006",
                name="[DEMO] Cámara IP Domo 4MP Hikvision",
                description="Cámara antivandálica con visión nocturna infrarroja para monitoreo de la recepción.",
                category_id=cat_cameras,
                brand="Hikvision",
                model="DS-2CD2143G2-I",
                serial_number="HK2023087654",
                mac_address="BC:54:36:55:66:77",
                location_id=locs["Blue Hawk > Piso 1 > Recepción > Mostrador"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Seguridad Física",
                purchase_date="2024-04-12",
                warranty_expiry="2026-04-12",
                supplier="Distribuidor CCTV",
                notes="Stream RTSP conectado al NVR principal.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0007",
                name="[DEMO] Monitor Dell UltraSharp 27\" 4K",
                description="Monitor IPS 4K con hub USB-C disponible para reemplazo de puestos operativos.",
                category_id=cat_monitors,
                brand="Dell Technologies",
                model="U2723QE",
                serial_number="CN08K91174261",
                mac_address=None,
                location_id=locs["Blue Hawk > Piso 1 > Almacén Central > Estante A > Caja 01"],
                status=AssetStatus.EN_ALMACEN.value,
                assigned_to=None,
                purchase_date="2024-06-25",
                warranty_expiry="2027-06-25",
                supplier="Dell Premier",
                notes="En caja original cerrado con cables HDMI y USB-C.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0008",
                name="[DEMO] UPS APC Smart-UPS RT 3000VA",
                description="Unidad de respaldo eléctrico online doble conversión para los racks de servidores.",
                category_id=cat_ups,
                brand="APC Schneider Electric",
                model="SRT3000XLA",
                serial_number="AS2139140022",
                mac_address="00:C0:B7:66:77:88",
                location_id=locs["Blue Hawk > Piso 2 > Sala de servidores > Rack 02 > U24"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Energía Crítica",
                purchase_date="2023-11-18",
                warranty_expiry="2026-11-18",
                supplier="Schneider Electric",
                notes="Baterías al 98% de salud según prueba diagnóstica.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0009",
                name="[DEMO] Switch PoE Ruijie RG-ES218GC-P",
                description="Switch administrable en la nube con falla en alimentación PoE de puertos 7 y 8.",
                category_id=cat_switches,
                brand="Ruijie Reyee",
                model="RG-ES218GC-P",
                serial_number="RJ9920148811",
                mac_address="68:DD:B7:11:22:99",
                location_id=locs["Blue Hawk > Piso 1 > Almacén Central > Estante B > Repuestos"],
                status=AssetStatus.EN_REPARACION.value,
                assigned_to="Soporte y Garantías",
                purchase_date="2023-09-05",
                warranty_expiry="2026-09-05",
                supplier="Ruijie Networks",
                notes="Enviado a revisión técnica de módulo de potencia.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0010",
                name="[DEMO] Laptop HP EliteBook 840 G8 (Dañada)",
                description="Equipo portátil con pantalla estrellada tras impacto en terreno.",
                category_id=cat_laptops,
                brand="HP",
                model="EliteBook 840 G8",
                serial_number="5CG1492JQP",
                mac_address="B4:B5:2F:33:44:55",
                location_id=locs["Blue Hawk > Piso 1 > Almacén Central > Estante B > Repuestos"],
                status=AssetStatus.DANADO.value,
                assigned_to=None,
                purchase_date="2022-07-15",
                warranty_expiry="2025-07-15",
                supplier="HP Commercial",
                notes="Pendiente de cotización de reemplazo de panel LED.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0011",
                name="[DEMO] Grabador NVR Uniview 16 Ch",
                description="Grabador de video con capacidad para 16 cámaras IP y 2 bahías SATA con discos de 8TB.",
                category_id=cat_nvrs,
                brand="Uniview",
                model="NVR302-16S2",
                serial_number="UN2100948572",
                mac_address="48:EA:63:99:88:77",
                location_id=locs["Blue Hawk > Piso 2 > Sala de servidores > Rack 02 > U24"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Seguridad Física",
                purchase_date="2024-03-22",
                warranty_expiry="2026-03-22",
                supplier="Distribuidor CCTV",
                notes="Configurado con grabación continua 30 días.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0012",
                name="[DEMO] Kit Certificador de Red Fluke",
                description="Generador de tonos y sonda inteligente para rastreo y verificación de cableado estructurado.",
                category_id=cat_tools,
                brand="Fluke Networks",
                model="Pro3000 Analog Probe",
                serial_number="FK882910",
                mac_address=None,
                location_id=locs["Blue Hawk > Piso 3 > Oficina de TI > Escritorio 04"],
                status=AssetStatus.NUEVO.value,
                assigned_to="Carlos Técnico de Campo",
                purchase_date="2024-09-01",
                warranty_expiry="2026-09-01",
                supplier="Fluke Direct",
                notes="Kit nuevo en estuche de transporte con baterías.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0013",
                name="[DEMO] UniFi Dream Machine Special Edition (UDM-SE)",
                description="Consola UniFi OS todo-en-uno con router de 10G, switch PoE integrado de 8 puertos y bahía para disco HDD NVR.",
                category_id=cat_firewalls,
                brand="Ubiquiti Networks",
                model="UDM-SE",
                serial_number="245A4C1188AA",
                mac_address="24:5A:4C:11:88:AA",
                location_id=locs["Blue Hawk > Piso 2 > Sala de servidores > Rack 01 > Switch principal"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Infraestructura y Seguridad Perimetral",
                purchase_date="2024-04-10",
                warranty_expiry="2026-04-10",
                supplier="Ubiquiti Direct",
                notes="UniFi OS v3.2.12. Controladora activa de red y Protect.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0014",
                name="[DEMO] Switch UniFi Pro 48 PoE (USW-Pro-48-PoE)",
                description="Switch administrable de 48 puertos Gigabit con 40 puertos PoE+ 802.3at, 8 puertos PoE++ 802.3bt y 4 puertos SFP+ 10G.",
                category_id=cat_switches,
                brand="Ubiquiti Networks",
                model="USW-Pro-48-PoE",
                serial_number="68D79A2299BB",
                mac_address="68:D7:9A:22:99:BB",
                location_id=locs["Blue Hawk > Piso 2 > Sala de servidores > Rack 01 > U12"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Distribución PoE Edificio",
                purchase_date="2024-05-15",
                warranty_expiry="2027-05-15",
                supplier="Ubiquiti Direct",
                notes="Presupuesto total PoE de 600W. Conectado por fibra SFP+ a UDM-SE.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0015",
                name="[DEMO] Switch UniFi Enterprise 8 PoE",
                description="Switch capa 3 con 8 puertos 2.5GbE PoE+ y 2 puertos 10G SFP+ para puestos técnicos de alto rendimiento.",
                category_id=cat_switches,
                brand="Ubiquiti Networks",
                model="USW-Enterprise-8-PoE",
                serial_number="70A74133AACC",
                mac_address="70:A7:41:33:AA:CC",
                location_id=locs["Blue Hawk > Piso 3 > Oficina de TI > Escritorio 04"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Laboratorio y Pruebas TI",
                purchase_date="2024-06-01",
                warranty_expiry="2027-06-01",
                supplier="Ubiquiti Direct",
                notes="Enlace 10G hacia rack central verificado a 9.4 Gbps.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0016",
                name="[DEMO] Access Point UniFi U6-Enterprise",
                description="Punto de acceso tri-banda Wi-Fi 6E (2.4GHz, 5GHz y 6GHz) con uplink 2.5GbE para alta densidad.",
                category_id=cat_ap,
                brand="Ubiquiti Networks",
                model="U6-Enterprise",
                serial_number="7483C244BBDD",
                mac_address="74:83:C2:44:BB:DD",
                location_id=locs["Blue Hawk > Piso 3 > Sala de Juntas > Mesa Principal"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Red Wi-Fi 6E Sala de Juntas",
                purchase_date="2024-06-15",
                warranty_expiry="2026-06-15",
                supplier="Ubiquiti Direct",
                notes="Canal de 160MHz en 6GHz habilitado con cifrado WPA3 Enterprise.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0017",
                name="[DEMO] Access Point UniFi U6-Mesh (Exterior)",
                description="Punto de acceso Wi-Fi 6 cilíndrico de exterior para cobertura de accesos peatonales y estacionamiento.",
                category_id=cat_ap,
                brand="Ubiquiti Networks",
                model="U6-Mesh",
                serial_number="78455855CCEE",
                mac_address="78:45:58:55:CC:EE",
                location_id=locs["Blue Hawk > Piso 1 > Recepción > Mostrador"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Área Externa y Recepción",
                purchase_date="2024-07-01",
                warranty_expiry="2026-07-01",
                supplier="Ubiquiti Direct",
                notes="Montaje mural con inyector PoE 48V.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0018",
                name="[DEMO] Cámara UniFi Protect G5 Professional 4K",
                description="Cámara IP 4K de alta resolución con sensor óptico 3x, micrófono integrado y visión nocturna IR hasta 25 metros.",
                category_id=cat_cameras,
                brand="Ubiquiti Networks",
                model="UVC-G5-Pro",
                serial_number="802AA866DDFF",
                mac_address="80:2A:A8:66:DD:FF",
                location_id=locs["Blue Hawk > Piso 1 > Pasillo Central > Techo > AP-01"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Videovigilancia Pasillo Central",
                purchase_date="2024-07-15",
                warranty_expiry="2026-07-15",
                supplier="Ubiquiti Direct",
                notes="Grabación continua en UDM-SE en calidad nativa 4K a 30 fps.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0019",
                name="[DEMO] Switch UniFi Flex Mini (En Almacén)",
                description="Switch Gigabit gestionable de 5 puertos compacto, alimentable por PoE 802.3af o USB-C.",
                category_id=cat_switches,
                brand="Ubiquiti Networks",
                model="USW-Flex-Mini",
                serial_number="84D81B77EE00",
                mac_address="84:D8:1B:77:EE:00",
                location_id=locs["Blue Hawk > Piso 1 > Almacén Central > Estante A > Caja 01"],
                status=AssetStatus.EN_ALMACEN.value,
                assigned_to=None,
                purchase_date="2024-08-01",
                warranty_expiry="2026-08-01",
                supplier="Ubiquiti Direct",
                notes="Nuevo en caja cerrado, listo para reemplazo en puestos de trabajo.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0020",
                name="[DEMO] UniFi Dream Machine Pro (UDM-Pro)",
                description="Consola de gestión de seguridad de red empresarial 10G con firewall IDS/IPS de 3.5 Gbps y bahía HDD de 3.5 pulgadas para UniFi Protect.",
                category_id=cat_firewalls,
                brand="Ubiquiti Networks",
                model="UDM-Pro",
                serial_number="245A4C2299BB",
                mac_address="24:5A:4C:22:99:BB",
                location_id=locs["Blue Hawk > Piso 2 > Sala de servidores > Rack 01 > Switch principal"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Seguridad Perimetral y Red",
                purchase_date="2024-03-10",
                warranty_expiry="2026-03-10",
                supplier="Ubiquiti Direct",
                notes="Respaldo caliente de gateway perimetral configurado con dual-WAN SFP+.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0021",
                name="[DEMO] Teléfono IP UniFi Talk Touch Max (VoIP)",
                description="Teléfono VoIP empresarial con pantalla táctil Full HD de 7 pulgadas, cámara frontal de 5MP, Bluetooth, Wi-Fi y PoE.",
                category_id=cat_phones,
                brand="Ubiquiti Networks",
                model="UT-Touch-Max",
                serial_number="8899AA112233",
                mac_address="88:99:AA:11:22:33",
                location_id=locs["Blue Hawk > Piso 3 > Oficina de TI > Escritorio 04"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Carlos Técnico de Campo",
                purchase_date="2024-06-20",
                warranty_expiry="2026-06-20",
                supplier="Ubiquiti Direct",
                notes="Extensión 102 configurada en UniFi Talk PBX con videollamadas internas habilitadas.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0022",
                name="[DEMO] Teléfono IP de Oficina Grandstream GXP2170",
                description="Teléfono IP empresarial de 12 líneas, 6 cuentas SIP, pantalla LCD a color de 4.3 pulgadas, audio HD, Bluetooth integrado y puertos Gigabit duales con PoE.",
                category_id=cat_phones,
                brand="Grandstream Networks",
                model="GXP2170",
                serial_number="GS2170889922",
                mac_address="00:0B:82:77:88:99",
                location_id=locs["Blue Hawk > Piso 1 > Recepción > Mostrador"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Recepción Blue Hawk",
                purchase_date="2024-02-18",
                warranty_expiry="2026-02-18",
                supplier="Distribuidor VoIP Latam",
                notes="Extensión principal 100 de recepción con módulo de teclas rápidas de marcación directa.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0023",
                name="[DEMO] Switch UniFi Standard 48 PoE (USW-48-PoE)",
                description="Switch gestionable de 48 puertos Gigabit con 32 puertos PoE+ 802.3at, 16 puertos Gigabit no PoE, 4 puertos SFP 1G y pantalla táctil de estado LCM de 1.3 pulgadas.",
                category_id=cat_switches,
                brand="Ubiquiti Networks",
                model="USW-48-PoE",
                serial_number="70A74155BBDD",
                mac_address="70:A7:41:55:BB:DD",
                location_id=locs["Blue Hawk > Piso 2 > Sala de servidores > Rack 02 > U24"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Conmutación Piso 2 y VoIP",
                purchase_date="2024-05-22",
                warranty_expiry="2027-05-22",
                supplier="Ubiquiti Direct",
                notes="Presupuesto PoE total de 195W para alimentación de teléfonos VoIP y puntos de acceso.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0024",
                name="[DEMO] Cámara UniFi Protect G5 Dome 2K",
                description="Cámara IP domo antivandálica IK08 con resolución 2K HD (4MP), micrófono y altavoz bidireccional, visión nocturna IR y lente gran angular.",
                category_id=cat_cameras,
                brand="Ubiquiti Networks",
                model="UVC-G5-Dome",
                serial_number="602232CC5566",
                mac_address="60:22:32:CC:55:66",
                location_id=locs["Blue Hawk > Piso 1 > Recepción > Mostrador"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Seguridad Física Recepción",
                purchase_date="2024-04-15",
                warranty_expiry="2026-04-15",
                supplier="Ubiquiti Direct",
                notes="Detección inteligente de personas y vehículos activada en UniFi Protect.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0025",
                name="[DEMO] Cerradura Magnética Inteligente UniFi Access Lock",
                description="Cerradura electromagnética de alta seguridad con fuerza de sujeción de 270 kg (600 lbs), sensor de posición de puerta e indicador LED.",
                category_id=cat_other,
                brand="Ubiquiti Networks",
                model="UA-Lock-Magnetic-270kg",
                serial_number="903BB944CC11",
                mac_address=None,
                location_id=locs["Blue Hawk > Piso 2 > Sala de servidores > Rack 01 > Switch principal"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Control de Acceso Sala de Servidores",
                purchase_date="2024-03-30",
                warranty_expiry="2026-03-30",
                supplier="Ubiquiti Direct",
                notes="Alimentada por 12VDC desde el UniFi Access Hub. Fail-safe ante corte de energía.",
                created_by_id=admin_user.id
            ),
            Asset(
                internal_code="BH-2026-0026",
                name="[DEMO] Lector Inteligente UniFi Access Reader G2 Pro",
                description="Lector de control de acceso NFC / Bluetooth con pantalla táctil, intercomunicador de video bidireccional y cámara de reconocimiento de tarjetas de personal.",
                category_id=cat_other,
                brand="Ubiquiti Networks",
                model="UA-G2-Pro",
                serial_number="903BB955DD22",
                mac_address="90:3B:B9:55:DD:22",
                location_id=locs["Blue Hawk > Piso 2 > Sala de servidores > Rack 01 > Switch principal"],
                status=AssetStatus.ACTIVO.value,
                assigned_to="Control de Acceso Sala de Servidores",
                purchase_date="2024-03-30",
                warranty_expiry="2026-03-30",
                supplier="Ubiquiti Direct",
                notes="Montado en el marco exterior de la puerta del Datacenter. Registro de accesos con foto de auditoría.",
                created_by_id=admin_user.id
            )
        ]

        db.add_all(demo_assets)
        db.commit()

        # Add initial audit logs for demo
        for asset in db.query(Asset).all():
            db.add(AuditLog(
                asset_id=asset.id,
                user_id=admin_user.id,
                user_name=admin_user.full_name,
                action="CREATE",
                field_name="Registro Inicial",
                old_value=None,
                new_value=f"Artículo {asset.internal_code} registrado en sistema",
                created_at=datetime.now(timezone.utc)
            ))

        db.commit()
        print("Demo assets and audit logs seeded successfully (sin fotos por defecto).")

    if postgres_seed_lock:
        db.execute(text("SELECT pg_advisory_unlock(2147483647)"))
    db.close()

if __name__ == "__main__":
    seed_database()
