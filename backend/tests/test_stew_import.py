"""Synthetic ZIP fixtures test import software only; no STEW research result."""
from pathlib import Path
import json
import zipfile
import pytest
from fastapi.testclient import TestClient
from backend.app import main
from backend.data import stew_import
from backend.data.stew import load_dataset
from backend.data.stew_import import DatasetImportError, import_stew_archive


def make_archive(path: Path, malformed: str | None = None, short: bool = False) -> Path:
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as archive:
        ratings = [f"{subject}, 2, 7" for subject in range(1, 49) if subject not in (5, 24, 42)]
        archive.writestr("STEW Dataset/ratings.txt", "\r\n".join(ratings) + "\r\n")
        for subject in range(1, 49):
            for condition in ("lo", "hi"):
                name = f"sub{subject:02d}_{condition}.txt"
                rows = 255 if short and name == "sub01_lo.txt" else 256
                lines = []
                for row in range(rows):
                    values = [subject + row / 100 + channel / 10 + (0.25 if condition == "hi" else 0) for channel in range(14)]
                    if malformed == name:
                        values = values[:-1]
                    lines.append(" ".join(str(value) for value in values))
                archive.writestr(f"STEW Dataset/{name}", "\r\n".join(lines) + "\r\n")
    return path


@pytest.fixture
def archive(tmp_path, monkeypatch):
    monkeypatch.setattr(stew_import, "EXPECTED_SAMPLES", 256)
    return make_archive(tmp_path / "synthetic-stew.zip")


def test_original_zip_import_and_missing_ratings(archive, tmp_path, config):
    destination = tmp_path / "private" / "dataset"
    report = import_stew_archive(archive, destination, archive.name)
    assert report["subject_count"] == 48
    assert report["recording_count"] == 96
    assert report["ratings"]["rated_subjects"] == 45
    assert report["ratings"]["missing_subjects"] == ["05", "24", "42"]
    assert report["label_provenance"]["type"] == "experimental_condition_proxy"
    assert report["training_started"] is False
    assert len(report["checksums"]) == 98
    assert report["recordings"][0]["samples"] == 256
    assert report["recordings"][0]["channels"] == 14
    dataset = load_dataset(destination, config)
    assert dataset.x.shape == (96, 14, 256)
    assert set(dataset.subjects) == {f"{subject:02d}" for subject in range(1, 49)}


def test_import_preserves_raw_bytes(archive, tmp_path):
    destination = tmp_path / "dataset"
    import_stew_archive(archive, destination)
    with zipfile.ZipFile(archive) as source:
        original = source.read("STEW Dataset/sub01_lo.txt")
    assert (destination / "sub01_lo.txt").read_bytes() == original
    assert (destination / "dataset_manifest.csv").is_file()
    assert (destination / "dataset_hashes.csv").is_file()


def test_import_rejects_malformed_recording(tmp_path, monkeypatch):
    monkeypatch.setattr(stew_import, "EXPECTED_SAMPLES", 256)
    archive = make_archive(tmp_path / "bad.zip", malformed="sub07_hi.txt")
    with pytest.raises(DatasetImportError, match=r"sub07_hi\.txt: expected 14 channels, found 13"):
        import_stew_archive(archive, tmp_path / "dataset")


def test_import_rejects_wrong_sample_count(tmp_path, monkeypatch):
    monkeypatch.setattr(stew_import, "EXPECTED_SAMPLES", 256)
    archive = make_archive(tmp_path / "short.zip", short=True)
    with pytest.raises(DatasetImportError, match=r"sub01_lo\.txt: expected 256 samples, found 255"):
        import_stew_archive(archive, tmp_path / "dataset")


def test_import_rejects_unsafe_path(tmp_path):
    archive = tmp_path / "unsafe.zip"
    with zipfile.ZipFile(archive, "w") as target:
        target.writestr("../ratings.txt", "1,2,8")
    with pytest.raises(DatasetImportError, match="Unsafe archive path"):
        import_stew_archive(archive, tmp_path / "dataset")


def test_status_api_after_zip_import_without_training(archive, tmp_path, monkeypatch):
    monkeypatch.setattr(main, "ROOT", tmp_path / "runtime")
    with TestClient(main.app) as client:
        assert client.get("/datasets/status").json()["available"] is False
        with archive.open("rb") as source:
            response = client.post("/datasets/import", files={"archive": ("STEW_Dataset.zip", source, "application/zip")})
        assert response.status_code == 200, response.text
        status = client.get("/datasets/status").json()
        assert status["available"] is True
        assert status["report"]["ratings"]["missing_subjects"] == ["05", "24", "42"]
        assert status["training_started"] is False
        assert client.get("/experiments").json() == []
        active = json.loads((tmp_path / "runtime" / "active-dataset.json").read_text())
        assert Path(active["folder"]).is_dir()
