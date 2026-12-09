"""API tests against an isolated temporary directory; no research claims."""
import pytest
from fastapi.testclient import TestClient
from backend.app import main

@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "ROOT", tmp_path)
    with TestClient(main.app) as client:
        yield client

def test_health(client):
    assert client.get("/health").json()["service"] == "QuantumMind"

def test_no_dataset_no_training(client):
    assert client.get("/datasets/validation").status_code == 404
    response = client.post("/experiments", json={"models": ["MLP-Adapter-44"]})
    assert response.status_code == 409
    assert client.get("/experiments").json() == []

def test_api_parameter_counts(client):
    counts = client.get("/models").json()["parameter_counts"]
    assert counts["QM-AdapNet-Lite"] == {"shared": 31, "adaptive": 13, "total": 44}
    assert counts["MLP-Adapter-44"]["total"] == 44

def test_unknown_model_blocked(client):
    assert client.post("/experiments", json={"models": ["fake"]}).status_code == 422

def test_calibration_blocked(client):
    assert client.post("/experiments", json={"calibration_k": 5}).status_code == 422

def test_upload_rejects_path_traversal(client):
    response = client.post("/datasets/validate", files=[("files", ("../manifest.json", b"{}")), ("files", ("signal.txt", b"1"))])
    assert response.status_code == 422

def test_real_validation_code_synthetic_fixture(client, synthetic_dataset, config, monkeypatch):
    # Short recordings are permitted only by this explicit synthetic-test override.
    monkeypatch.setattr(main, "read_config", lambda: config)
    files = [("files", (p.name, p.read_bytes())) for p in synthetic_dataset.iterdir()]
    response = client.post("/datasets/validate", files=files)
    assert response.status_code == 200, response.text
    assert response.json()["subject_count"] == 48
    assert client.get("/datasets/validation").json()["epochs"] == 96
