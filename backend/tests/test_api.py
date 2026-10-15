import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def get_auth_headers(username="admin", password="admin123"):
    login_res = client.post("/api/v1/auth/login", json={"username": username, "password": password})
    token = login_res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["status"] == "online"

def test_auth_login():
    response = client.post("/api/v1/auth/login", json={"username": "admin", "password": "admin123"})
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["role"] == "admin"

def test_switch_demo_backdoor_is_removed():
    """Verify that the critical unauthenticated backdoor /switch-demo-user/ is completely removed."""
    response = client.post("/api/v1/auth/switch-demo-user/admin")
    assert response.status_code == 404 or response.status_code == 405

def test_unauthenticated_read_endpoints_rejected():
    """Verify that sensitive endpoints require authentication and reject anonymous access."""
    assert client.get("/api/v1/assets/").status_code == 401
    assert client.get("/api/v1/stats/dashboard").status_code == 401
    assert client.get("/api/v1/data/export/csv").status_code == 401
    assert client.get("/api/v1/categories/").status_code == 401
    assert client.get("/api/v1/locations/").status_code == 401
    assert client.post("/api/v1/ai/parse-label", json={"raw_text": "test"}).status_code == 401

def test_get_dashboard_stats():
    headers = get_auth_headers()
    response = client.get("/api/v1/stats/dashboard", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "counters" in data
    assert data["counters"]["total"] >= 12
    assert data["counters"]["activo"] >= 5

def test_get_assets_and_filters():
    headers = get_auth_headers()
    # Fetch all
    response = client.get("/api/v1/assets/", headers=headers)
    assert response.status_code == 200
    assets = response.json()
    assert len(assets) >= 12

    # Filter by search
    response_search = client.get("/api/v1/assets/?query=Catalyst", headers=headers)
    assert response_search.status_code == 200
    assert len(response_search.json()) >= 1
    assert "Cisco" in response_search.json()[0]["brand"]

    # Filter by status
    response_status = client.get("/api/v1/assets/?status=Activo", headers=headers)
    assert response_status.status_code == 200
    for a in response_status.json():
        assert a["status"] == "Activo"

def test_duplicate_serial_prevention():
    headers = get_auth_headers()

    # Attempt to create asset with existing serial FCW2340L0AB
    payload = {
        "name": "Test Duplicate Serial",
        "category_id": 1,
        "location_id": 1,
        "serial_number": "FCW2340L0AB",
        "status": "Nuevo"
    }
    response = client.post("/api/v1/assets/", json=payload, headers=headers)
    assert response.status_code == 400
    assert "Ya existe un artículo con el número de serie" in response.json()["detail"]

def test_export_csv():
    headers = get_auth_headers()
    response = client.get("/api/v1/data/export/csv", headers=headers)
    assert response.status_code == 200
    assert "text/csv" in response.headers["content-type"]
    assert "BH-2026-" in response.text

def test_unauthenticated_post_rejected():
    payload = {
        "name": "Should Fail Unauthenticated",
        "category_id": 1,
        "location_id": 1
    }
    response = client.post("/api/v1/assets/", json=payload)
    assert response.status_code == 401

def test_get_asset_by_internal_code():
    headers = get_auth_headers()
    response = client.get("/api/v1/assets/code/BH-2026-0001", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["internal_code"] == "BH-2026-0001"
    assert "Cisco" in data["brand"]

def test_ai_parse_label_unifi():
    headers = get_auth_headers()
    raw_label = """
    Ubiquiti Inc.
    UniFi Dream Machine Special Edition
    Model: UDM-SE
    MAC: 24:5A:4C:99:88:77
    S/N: 245A4C998877A1B2
    Power: 100-240V ~ 50/60Hz
    """
    response = client.post("/api/v1/ai/parse-label", json={"raw_text": raw_label}, headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["brand"] == "Ubiquiti"
    assert "UDM-SE" in data["model"]
    assert data["mac_address"] == "24:5A:4C:99:88:77"
    assert data["serial_number"] == "245A4C998877A1B2"
    assert data["suggested_category_name"] == "Firewalls"
    assert data["confidence"] >= 0.85

def test_ai_parse_label_duplicate_detection():
    headers = get_auth_headers()
    raw_label = """
    CISCO SYSTEMS
    Catalyst 9300 48-Port PoE+
    SN: FCW2340L0AB
    MAC: 00:1A:2B:3C:4D:01
    """
    response = client.post("/api/v1/ai/parse-label", json={"raw_text": raw_label}, headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["brand"] == "Cisco"
    assert data["serial_number"] == "FCW2340L0AB"
    assert data["duplicate_warning"] is not None
    assert "ya está registrado" in data["duplicate_warning"]

def test_users_admin_access_and_crud():
    import uuid
    uid = uuid.uuid4().hex[:6]
    test_uname = f"mario_{uid}"
    test_email = f"mario_{uid}@bluehawk.tech"

    headers = get_auth_headers()

    # List users
    list_res = client.get("/api/v1/users/", headers=headers)
    assert list_res.status_code == 200
    users = list_res.json()
    assert len(users) >= 4

    # Create new technician
    new_user_data = {
        "username": test_uname,
        "email": test_email,
        "full_name": "Mario Redes y Fibra",
        "role": "tecnico",
        "password": "marioPassword123",
        "is_active": True
    }
    create_res = client.post("/api/v1/users/", json=new_user_data, headers=headers)
    assert create_res.status_code == 201
    created = create_res.json()
    user_id = created["id"]
    assert created["username"] == test_uname
    assert created["role"] == "tecnico"

    # Update technician password and full name
    update_res = client.put(
        f"/api/v1/users/{user_id}",
        json={"full_name": "Mario Especialista Redes", "password": "newMarioPassword456"},
        headers=headers
    )
    assert update_res.status_code == 200
    assert update_res.json()["full_name"] == "Mario Especialista Redes"

    # Login with new credentials
    mario_login = client.post("/api/v1/auth/login", json={"username": test_uname, "password": "newMarioPassword456"})
    assert mario_login.status_code == 200
    assert mario_login.json()["user"]["username"] == test_uname

def test_users_forbidden_for_non_admin():
    # Login as tecnico
    login_res = client.post("/api/v1/auth/login", json={"username": "tecnico", "password": "tecnico123"})
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Attempt to list users -> 403 Forbidden
    list_res = client.get("/api/v1/users/", headers=headers)
    assert list_res.status_code == 403

    # Attempt to create user -> 403 Forbidden
    create_res = client.post("/api/v1/users/", json={
        "username": "hacker",
        "email": "hacker@test.com",
        "full_name": "Hacker",
        "role": "admin",
        "password": "password"
    }, headers=headers)
    assert create_res.status_code == 403

def test_inactive_user_cannot_login():
    import uuid
    uid = uuid.uuid4().hex[:6]
    test_uname = f"temp_{uid}"
    test_email = f"temp_{uid}@bluehawk.tech"

    headers = get_auth_headers()

    # Create temporary user
    create_res = client.post("/api/v1/users/", json={
        "username": test_uname,
        "email": test_email,
        "full_name": "Usuario Temporal",
        "role": "consulta",
        "password": "tempPassword123",
        "is_active": True
    }, headers=headers)
    assert create_res.status_code == 201
    user_id = create_res.json()["id"]

    # Deactivate
    delete_res = client.delete(f"/api/v1/users/{user_id}", headers=headers)
    assert delete_res.status_code == 200

    # Attempt to login -> 403 Forbidden
    login_res = client.post("/api/v1/auth/login", json={"username": test_uname, "password": "tempPassword123"})
    assert login_res.status_code == 403
    assert "desactivada" in login_res.json()["detail"].lower()

def test_create_category_and_duplicate_prevention():
    import uuid
    headers = get_auth_headers()

    cat_name = f"TestCat_{uuid.uuid4().hex[:6]}"
    res = client.post("/api/v1/categories/", json={
        "name": cat_name,
        "icon": "wifi",
        "description": "Categoría creada en test unitario"
    }, headers=headers)
    assert res.status_code == 201
    data = res.json()
    assert data["name"] == cat_name
    assert data["icon"] == "wifi"

    # Duplicate check
    res_dup = client.post("/api/v1/categories/", json={
        "name": cat_name,
        "icon": "wifi"
    }, headers=headers)
    assert res_dup.status_code == 400
    assert "Ya existe una categoría" in res_dup.json()["detail"]

def test_create_location_and_duplicate_prevention():
    import uuid
    headers = get_auth_headers()

    uid = uuid.uuid4().hex[:4]
    loc_payload = {
        "building": "Blue Hawk",
        "floor": f"Piso {uid}",
        "room_or_office": "Laboratorio IA",
        "rack_or_shelf": "Rack Test",
        "box_or_area": "Gaveta 1"
    }
    res = client.post("/api/v1/locations/", json=loc_payload, headers=headers)
    assert res.status_code == 201
    data = res.json()
    assert f"Blue Hawk > Piso {uid} > Laboratorio IA > Rack Test > Gaveta 1" == data["full_path"]

    # Duplicate check
    res_dup = client.post("/api/v1/locations/", json=loc_payload, headers=headers)
    assert res_dup.status_code == 400
    assert "Ya existe una ubicación registrada" in res_dup.json()["detail"]

def test_category_update_and_delete():
    import uuid
    headers = get_auth_headers()

    uid = uuid.uuid4().hex[:6]
    cat_res = client.post("/api/v1/categories/", json={"name": f"TempCat_{uid}", "icon": "server"}, headers=headers)
    assert cat_res.status_code == 201
    cat_id = cat_res.json()["id"]

    # Update category
    upd_res = client.put(f"/api/v1/categories/{cat_id}", json={"name": f"UpdatedCat_{uid}", "icon": "cpu"}, headers=headers)
    assert upd_res.status_code == 200
    assert upd_res.json()["name"] == f"UpdatedCat_{uid}"
    assert upd_res.json()["icon"] == "cpu"

    # Delete category
    del_res = client.delete(f"/api/v1/categories/{cat_id}", headers=headers)
    assert del_res.status_code == 200

def test_location_update_and_delete():
    import uuid
    headers = get_auth_headers()

    uid = uuid.uuid4().hex[:4]
    loc_payload = {
        "building": "Blue Hawk",
        "floor": f"Piso {uid}",
        "room_or_office": "Oficina Temporal",
        "rack_or_shelf": "Rack 1",
        "box_or_area": "Caja 1"
    }
    loc_res = client.post("/api/v1/locations/", json=loc_payload, headers=headers)
    assert loc_res.status_code == 201
    loc_id = loc_res.json()["id"]

    # Update location
    upd_res = client.put(f"/api/v1/locations/{loc_id}", json={"room_or_office": "Oficina Permanente"}, headers=headers)
    assert upd_res.status_code == 200
    assert "Oficina Permanente" in upd_res.json()["full_path"]

    # Delete location
    del_res = client.delete(f"/api/v1/locations/{loc_id}", headers=headers)
    assert del_res.status_code == 200

def test_password_policy_enforcement_minimum_8_chars():
    import uuid
    headers = get_auth_headers()
    uid = uuid.uuid4().hex[:6]

    # Try creating user with 5-character password -> should be rejected with 400
    res = client.post("/api/v1/users/", json={
        "username": f"weak_{uid}",
        "email": f"weak_{uid}@test.com",
        "full_name": "Weak Pass User",
        "role": "tecnico",
        "password": "short"
    }, headers=headers)
    assert res.status_code == 400
    assert "8 caracteres" in res.json()["detail"]

def test_loan_policy_15_days_auto_tracking():
    import uuid
    headers = get_auth_headers()
    uid = uuid.uuid4().hex[:6]

    # Create an assigned asset
    payload = {
        "name": f"Laptop Loan Test {uid}",
        "category_id": 1,
        "location_id": 1,
        "status": "Asignado",
        "assigned_to": "Ingeniero Soporte"
    }
    res = client.post("/api/v1/assets/", json=payload, headers=headers)
    assert res.status_code == 201
    data = res.json()
    assert data["loan_start_date"] is not None
    assert data["loan_due_date"] is not None
    # Verify loan_due_date is ~15 days after loan_start_date
    from datetime import datetime
    start = datetime.fromisoformat(data["loan_start_date"].replace("Z", "+00:00"))
    due = datetime.fromisoformat(data["loan_due_date"].replace("Z", "+00:00"))
    diff_days = (due - start).days
    assert diff_days == 15

def test_assets_pagination():
    headers = get_auth_headers()
    # Fetch with limit=2
    res = client.get("/api/v1/assets/?skip=0&limit=2", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 2

