"""Isolated scanner tests: no production database or paid API calls."""
import json
from types import SimpleNamespace

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.api.ai_assist import router
from app.api.assets import router as assets_router
from app.api.auth import get_current_user
from app.core.config import settings
from app.db.database import Base, get_db
from app.db.models import Asset, Category

IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII="


@pytest.fixture
def client(monkeypatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        db.add(Category(id=1, name="Switches"))
        db.commit()
    app = FastAPI()
    app.include_router(router)
    app.include_router(assets_router)

    def session():
        with Session(engine) as db:
            yield db

    app.dependency_overrides[get_db] = session
    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=1, role="admin")
    if hasattr(settings, "OPENAI_API_KEY"):
        monkeypatch.setattr(settings, "OPENAI_API_KEY", "test-key")
    with TestClient(app) as test_client:
        yield test_client, engine
    engine.dispose()


def mock_vision(monkeypatch, **overrides):
    data = dict(brand="Cisco", model="C9300-48P", serial_number="FCW999TEST", mac_address=None,
                category_name="Switches", confidence=0.98, model_visible=True,
                identifier_visible=True, label_text="Cisco Model: C9300-48P S/N: FCW999TEST", warning=None)
    data.update(overrides)

    def post(url, **kwargs):
        assert url == "https://api.openai.com/v1/responses"
        assert kwargs["json"]["store"] is False
        assert kwargs["json"]["input"][0]["content"][1]["image_url"] == IMAGE
        return httpx.Response(200, request=httpx.Request("POST", url), json={"status": "completed", "output": [
            {"type": "message", "content": [{"type": "output_text", "text": json.dumps(data)}]}
        ]})

    monkeypatch.setattr(httpx, "post", post)


def test_image_preserves_exact_model_and_allows_automatic_registration(client, monkeypatch):
    mock_vision(monkeypatch)
    res = client[0].post("/ai/parse-label", json={"raw_text": "FCW999TEST", "image_data_url": IMAGE})
    assert res.status_code == 200
    data = res.json()
    assert data["model"] == "C9300-48P"
    assert data["recognition_source"] == "openai_vision"
    assert data["auto_register_eligible"] is True
    assert data["suggested_category_id"] == 1


@pytest.mark.parametrize("overrides", [
    {"model_visible": False}, {"identifier_visible": False}, {"confidence": 0.7},
    {"serial_number": None}, {"warning": "Etiqueta borrosa"}, {"category_name": "No existe"},
    {"label_text": "Cisco: etiqueta ilegible"},
])
def test_uncertain_recognition_needs_review(client, monkeypatch, overrides):
    mock_vision(monkeypatch, **overrides)
    data = client[0].post("/ai/parse-label", json={"image_data_url": IMAGE}).json()
    assert data["auto_register_eligible"] is False


def test_serial_match_is_case_insensitive_and_prevents_auto_registration(client, monkeypatch):
    with Session(client[1]) as db:
        db.add(Asset(name="Existing switch", internal_code="BH-2026-0999", category_id=1,
                     location_id=1, serial_number="fcw999test", status="Activo"))
        db.commit()
    mock_vision(monkeypatch)
    data = client[0].post("/ai/parse-label", json={"image_data_url": IMAGE}).json()
    assert data["duplicate_asset_code"] == "BH-2026-0999"
    assert data["auto_register_eligible"] is False


def test_plain_barcode_or_url_never_becomes_a_guessed_serial(client):
    data = client[0].post("/ai/parse-label", json={"raw_text": "https://example.com/device/123"}).json()
    assert data["auto_register_eligible"] is False
    assert data["model"] is None
    assert data["serial_number"] is None


def test_mac_is_not_automatically_a_serial(client):
    data = client[0].post("/ai/parse-label", json={"raw_text": "MAC: 245A4C998877"}).json()
    assert data["serial_number"] is None
    assert data["mac_address"] == "24:5A:4C:99:88:77"


def test_missing_api_key_reports_configuration_and_blocks_auto_registration(client, monkeypatch):
    monkeypatch.setattr(settings, "OPENAI_API_KEY", "")
    data = client[0].post("/ai/parse-label", json={"image_data_url": IMAGE}).json()
    assert data["recognition_source"] == "heuristic"
    assert data["auto_register_eligible"] is False
    assert "configurado" in data["recognition_warning"]


@pytest.mark.parametrize("status", [401, 403, 429, 500])
def test_provider_error_status_is_handled_safely(client, monkeypatch, status):
    monkeypatch.setattr(httpx, "post", lambda url, **kwargs: httpx.Response(status, request=httpx.Request("POST", url)))
    data = client[0].post("/ai/parse-label", json={"image_data_url": IMAGE}).json()
    assert data["recognition_warning"]
    assert data["auto_register_eligible"] is False


@pytest.mark.parametrize("error", [{"code": "insufficient_quota"}, {"code": "credit_balance_exhausted", "type": "insufficient_quota"}])
def test_quota_exhaustion_is_distinct_from_rate_limiting(client, monkeypatch, error):
    monkeypatch.setattr(httpx, "post", lambda url, **kwargs: httpx.Response(429, request=httpx.Request("POST", url),
        json={"error": error}))
    data = client[0].post("/ai/parse-label", json={"image_data_url": IMAGE}).json()
    assert "saldo" in data["recognition_warning"]
    assert data["auto_register_eligible"] is False


def test_rate_limiting_requires_waiting_instead_of_billing(client, monkeypatch):
    monkeypatch.setattr(httpx, "post", lambda url, **kwargs: httpx.Response(429, request=httpx.Request("POST", url),
        json={"error": {"code": "rate_limit_exceeded"}}))
    data = client[0].post("/ai/parse-label", json={"image_data_url": IMAGE}).json()
    assert "Espera" in data["recognition_warning"]
    assert "saldo" not in data["recognition_warning"]


@pytest.mark.parametrize("result", [
    {"status": "incomplete", "output": []},
    {"status": "completed", "output": [{"type": "message", "content": [{"type": "refusal"}]}]},
    {"status": "completed", "output": [{"type": "message", "content": [{"type": "output_text", "text": "bad json"}]}]},
])
def test_invalid_or_refused_output_needs_review(client, monkeypatch, result):
    monkeypatch.setattr(httpx, "post", lambda url, **kwargs: httpx.Response(200, request=httpx.Request("POST", url), json=result))
    data = client[0].post("/ai/parse-label", json={"image_data_url": IMAGE}).json()
    assert data["recognition_warning"]
    assert data["auto_register_eligible"] is False


@pytest.mark.parametrize("identifier", [{"serial_number": "fcw999test"}, {"mac_address": "24-5a-4c-99-88-77"}])
def test_create_checks_duplicates_before_writing(client, identifier):
    with Session(client[1]) as db:
        db.add(Asset(name="Existing switch", internal_code="BH-2026-0999", category_id=1,
                     location_id=1, serial_number="FCW999TEST", mac_address="24:5A:4C:99:88:77", status="Activo"))
        db.commit()
    response = client[0].post("/assets/", json={"name": "New switch", "category_id": 1, "location_id": 1, **identifier})
    assert response.status_code == 400


def test_provider_failure_returns_reviewable_fallback_without_secrets(client, monkeypatch):
    def fail(*args, **kwargs):
        raise httpx.ConnectError("test-key must not leak")
    monkeypatch.setattr(httpx, "post", fail)
    response = client[0].post("/ai/parse-label", json={"raw_text": "Model: C9300-48P", "image_data_url": IMAGE})
    assert response.status_code == 200
    assert response.json()["auto_register_eligible"] is False
    assert response.json()["recognition_warning"]
    assert "test-key" not in response.text


@pytest.mark.parametrize("image", ["https://example.com/photo.jpg", "data:image/png;base64,invalid", "data:text/plain;base64,SGVsbG8="])
def test_rejects_invalid_image_before_provider_call(client, image):
    assert client[0].post("/ai/parse-label", json={"image_data_url": image}).status_code == 422
