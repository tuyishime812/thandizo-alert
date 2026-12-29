import os
import sys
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

    backend_dir = str(Path(__file__).resolve().parents[1])
    if backend_dir not in sys.path:
        sys.path.insert(0, backend_dir)
    for m in list(sys.modules):
        if m == "main" or m == "app" or m.startswith("app."):
            del sys.modules[m]
    import main
    return TestClient(main.app)


def test_ai_triage_returns_suggestion(tmp_path):
    with make_client(tmp_path) as client:
        # citizen login
        r = client.post("/api/auth/login", json={"name": "Grace", "phone": "0888", "role": "citizen", "department": "", "password": ""})
        assert r.status_code == 200
        headers = {"Authorization": f"Bearer {r.json()['token']}"}

        res = client.post("/api/ai/triage", json={
            "text": "There is a fire burning a house and people are trapped inside",
            "kind": "Other",
            "area": "Kawale",
        }, headers=headers)
        assert res.status_code == 200
        data = res.json()
        assert data["suggested_kind"] in ("Fire / hazard", "Other", "Assault", "Flood / weather")
        assert data["urgency"] in ("High", "Critical", "Medium", "Low")
        assert data["recommended_department"]
        assert 0 <= data["confidence"] <= 1
        assert "disclaimer" in data


def test_ai_insights_requires_official(tmp_path):
    with make_client(tmp_path) as client:
        r = client.post("/api/auth/login", json={"name": "Grace", "phone": "0888", "role": "citizen", "department": "", "password": ""})
        token = r.json()["token"]
        res = client.get("/api/ai/insights", headers={"Authorization": f"Bearer {token}"})
        assert res.status_code == 403
