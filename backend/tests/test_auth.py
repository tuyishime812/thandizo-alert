import os
import sys
import importlib
from pathlib import Path

from fastapi.testclient import TestClient


def make_client(tmp_path):
    db_path = tmp_path / "test.db"
    os.environ["THANDIZO_DATABASE_URL"] = f"sqlite:///{db_path}"
    os.environ["THANDIZO_SECRET_KEY"] = "test-secret-key-not-default"
    os.environ["THANDIZO_BOOTSTRAP_ADMIN_ENABLED"] = "1"
    os.environ["THANDIZO_BOOTSTRAP_ADMIN_NAME"] = "Admin"
    os.environ["THANDIZO_BOOTSTRAP_ADMIN_PHONE"] = ""
    os.environ["THANDIZO_BOOTSTRAP_ADMIN_PASSWORD"] = "AdminPass!123"
    os.environ["THANDIZO_ENV"] = "development"
    os.environ["THANDIZO_ALLOW_CITIZEN_SELF_REGISTER"] = "1"

    # Ensure backend dir is importable
    backend_dir = str(Path(__file__).resolve().parents[1])
    if backend_dir not in sys.path:
        sys.path.insert(0, backend_dir)

    # Clear cached app modules so env is re-read
    for m in list(sys.modules):
        if m == "main" or m == "app" or m.startswith("app."):
            del sys.modules[m]

    import main  # noqa: WPS433
    return TestClient(main.app)


def test_official_self_registration_blocked(tmp_path):
    with make_client(tmp_path) as client:
        r = client.post("/api/auth/login", json={
            "name": "Attacker",
            "phone": "",
            "role": "official",
            "department": "Administrator",
            "password": "anything123",
        })
        assert r.status_code == 401
        detail = r.json().get("detail", "").lower()
        assert "invalid" in detail or "not provisioned" in detail


def test_bootstrap_admin_can_login_and_create_official(tmp_path):
    with make_client(tmp_path) as client:
        # bootstrap admin login
        r = client.post("/api/auth/login", json={
            "name": "Admin",
            "phone": "",
            "role": "official",
            "department": "Administrator",
            "password": "AdminPass!123",
        })
        assert r.status_code == 200, r.text
        token = r.json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        # create official
        r2 = client.post("/api/admin/users", json={
            "name": "Officer One",
            "department": "Police",
            "phone": "0999000000",
            "password": "OfficerPass!123",
        }, headers=headers)
        assert r2.status_code == 200, r2.text
        assert r2.json()["department"] == "Police"

        # created official can login
        r3 = client.post("/api/auth/login", json={
            "name": "Officer One",
            "phone": "0999000000",
            "role": "official",
            "department": "Police",
            "password": "OfficerPass!123",
        })
        assert r3.status_code == 200, r3.text
        assert r3.json()["user"]["role"] == "official"


def test_citizen_can_self_register_in_demo(tmp_path):
    with make_client(tmp_path) as client:
        r = client.post("/api/auth/login", json={
            "name": "Grace",
            "phone": "0888000000",
            "role": "citizen",
            "department": "",
            "password": "",
        })
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["user"]["role"] == "citizen"
        assert data["token"]
