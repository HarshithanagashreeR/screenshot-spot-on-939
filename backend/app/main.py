"""Private single-researcher FastAPI service. Bind locally or use a protected reverse proxy."""
from datetime import datetime, timezone
from pathlib import Path
from threading import Lock, Thread
from contextlib import asynccontextmanager
import json
import os
import shutil
import uuid
import zipfile
import numpy as np
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from backend.data.stew import load_dataset
from backend.data.stew_import import DatasetImportError, MAX_ARCHIVE_BYTES, import_stew_archive
from backend.training.protocol import read_config, validate_config, MODELS
from backend.training.engine import execute, write_json
from backend.training.checkpoints import predict_checkpoint

ROOT = Path(os.environ.get("QUANTUMMIND_DATA_DIR", str(Path.home() / "quantummind-data"))).resolve()
RUN_LOCK = Lock()

def get_root():
    ROOT.mkdir(parents=True, exist_ok=True)
    return ROOT

@asynccontextmanager
async def lifespan(app):
    for path in get_root().glob("experiments/*/experiment.json"):
        state = json.loads(path.read_text())
        if state["status"] in ["running", "queued"]:
            state.update(status="failed", message="Interrupted by service restart; retained artifacts are partial")
            write_json(path, state)
    yield

app = FastAPI(title="QuantumMind Research API", version="0.1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=os.environ.get("QUANTUMMIND_ORIGINS", "http://localhost:8080").split(","), allow_credentials=False, allow_methods=["GET", "POST"], allow_headers=["Content-Type"])

class ExperimentConfig(BaseModel):
    seed: int = 42
    epochs: int = Field(default=30, ge=1, le=500)
    batch_size: int = Field(default=32, ge=1, le=1024)
    learning_rate: float = Field(default=.001, gt=0, le=1)
    calibration_k: int = 0
    models: list[str] = Field(default_factory=lambda: MODELS.copy())

class PredictionRequest(BaseModel):
    checkpoint: str
    epochs: list[list[list[float]]] = Field(min_length=1, max_length=128)

def experiment_path(experiment_id):
    if not experiment_id.startswith("qm-") or "/" in experiment_id or "\\" in experiment_id or ".." in experiment_id:
        raise HTTPException(400, "Invalid experiment ID")
    path = get_root() / "experiments" / experiment_id
    if not (path / "experiment.json").is_file():
        raise HTTPException(404, "Experiment not found")
    return path

@app.get("/health")
def health():
    return {"status": "ok", "service": "QuantumMind", "version": "0.1.0", "execution": "real CPU research service", "calibration": "k=0 only"}

@app.get("/models")
def models():
    from backend.models.qm_adapnet_lite import QuantumAdapter
    from backend.models.unentangled_vqc import UnentangledVQC
    from backend.models.mlp_adapter import MLPAdapter44
    from backend.models.eegnet import EEGNet
    return {"models": MODELS, "parameter_counts": {"QM-AdapNet-Lite": QuantumAdapter().parameter_counts(), "Unentangled-VQC": UnentangledVQC().parameter_counts(), "MLP-Adapter-44": {"total": sum(p.numel() for p in MLPAdapter44().parameters())}, "EEGNet-EndToEnd": {"total": sum(p.numel() for p in EEGNet().parameters())}}, "defaults": read_config()}

@app.get("/datasets/validation")
def validation_status():
    path = get_root() / "active-dataset.json"
    if not path.is_file():
        raise HTTPException(404, "No dataset validated")
    record = json.loads(path.read_text())
    return record["report"]

@app.get("/datasets/status")
def dataset_status():
    path = get_root() / "active-dataset.json"
    if not path.is_file():
        return {"available": False, "message": "No STEW dataset imported", "training_started": False}
    record = json.loads(path.read_text())
    folder = Path(record["folder"])
    if not folder.is_dir() or not (folder / "manifest.json").is_file():
        return {"available": False, "message": "The active dataset is unavailable; import it again", "training_started": False}
    return {"available": True, "dataset_id": folder.name, "report": record["report"], "message": "Validated STEW dataset available", "training_started": False}

@app.post("/datasets/import")
async def import_dataset(archive: UploadFile = File(...)):
    if RUN_LOCK.locked():
        raise HTTPException(409, "Dataset import disabled during an active experiment")
    if not (archive.filename or "").lower().endswith(".zip"):
        raise HTTPException(422, "Upload the original STEW_Dataset.zip archive")
    temporary = get_root() / f".stew-upload-{uuid.uuid4()}.zip"
    folder = get_root() / "datasets" / str(uuid.uuid4())
    size = 0
    try:
        with temporary.open("xb") as dest:
            while chunk := await archive.read(1024 * 1024):
                size += len(chunk)
                if size > MAX_ARCHIVE_BYTES:
                    raise DatasetImportError("ZIP exceeds the 128 MiB upload limit; import it locally on the research server")
                dest.write(chunk)
        if not size:
            raise DatasetImportError("The uploaded ZIP is empty")
        report = import_stew_archive(temporary, folder, archive.filename or "STEW_Dataset.zip")
        write_json(get_root() / "active-dataset.json", {"folder": str(folder), "report": report})
        return report
    except DatasetImportError as exc:
        if folder.exists():
            shutil.rmtree(folder)
        raise HTTPException(422, str(exc)) from exc
    finally:
        await archive.close()
        temporary.unlink(missing_ok=True)

@app.post("/datasets/validate")
async def validate_dataset(files: list[UploadFile] = File(...)):
    if RUN_LOCK.locked():
        raise HTTPException(409, "Dataset upload disabled during an active experiment")
    if not 2 <= len(files) <= 1000:
        raise HTTPException(400, "Supply manifest.json and recording files (maximum 1000 files)")
    folder = get_root() / "datasets" / str(uuid.uuid4())
    folder.mkdir(parents=True)
    names, size = set(), 0
    try:
        for file in files:
            name = file.filename or ""
            if Path(name).name != name or "\\" in name or name.startswith(".") or not name or name in names:
                raise ValueError("Use unique plain filenames without paths")
            if not (name == "manifest.json" or Path(name).suffix.lower() in [".txt", ".csv"]):
                raise ValueError("Only manifest.json and numeric TXT/CSV recordings are accepted")
            names.add(name)
            with (folder / name).open("wb") as dest:
                while chunk := await file.read(1024 * 1024):
                    size += len(chunk)
                    if size > 1024 ** 3:
                        raise ValueError("Upload exceeds 1 GiB; use the command-line pipeline for larger datasets")
                    dest.write(chunk)
        dataset = load_dataset(folder, read_config())
        write_json(get_root() / "active-dataset.json", {"folder": str(folder), "report": dataset.report})
        return dataset.report
    except (ValueError, KeyError, OSError, TypeError) as exc:
        shutil.rmtree(folder)
        raise HTTPException(422, str(exc)) from exc

@app.get("/experiments")
def history():
    return sorted([json.loads(p.read_text()) for p in get_root().glob("experiments/*/experiment.json")], key=lambda e: e["created_at"], reverse=True)

@app.post("/experiments", status_code=202)
def start_experiment(request: ExperimentConfig):
    config = {**read_config(), **request.model_dump()}
    try:
        validate_config(config)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    active = get_root() / "active-dataset.json"
    if not active.is_file():
        raise HTTPException(409, "Upload and validate the real STEW dataset first")
    if not RUN_LOCK.acquire(blocking=False):
        raise HTTPException(409, "An experiment is already running")
    dataset_root = Path(json.loads(active.read_text())["folder"])
    identifier = "qm-" + datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S") + "-" + uuid.uuid4().hex[:8]
    folder = get_root() / "experiments" / identifier
    folder.mkdir(parents=True)
    queued = {"id": identifier, "created_at": datetime.now(timezone.utc).isoformat(), "status": "queued", "progress": 0, "message": "Queued for real training", "results": []}
    write_json(folder / "experiment.json", queued)
    def work():
        try:
            execute(dataset_root, folder, config)
        finally:
            RUN_LOCK.release()
    Thread(target=work, daemon=True).start()
    return queued

@app.get("/experiments/{experiment_id}")
def get_experiment(experiment_id: str):
    return json.loads((experiment_path(experiment_id) / "experiment.json").read_text())

@app.get("/experiments/{experiment_id}/checkpoints")
def checkpoints(experiment_id: str):
    folder = experiment_path(experiment_id)
    return [{"file": str(p.relative_to(folder)), "bytes": p.stat().st_size, "format": p.suffix, "trusted_local_only": True} for p in folder.rglob("*") if p.suffix in [".pt", ".joblib"]]

@app.get("/experiments/{experiment_id}/artifacts")
def download(experiment_id: str):
    folder = experiment_path(experiment_id)
    state = json.loads((folder / "experiment.json").read_text())
    if state["status"] in ["queued", "running"]:
        raise HTTPException(409, "Wait for execution to end before downloading artifacts")
    archive = folder.parent / f"{experiment_id}.zip"
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as out:
        for file in folder.rglob("*"):
            if file.is_file() and file.suffix != ".tmp":
                out.write(file, str(file.relative_to(folder)))
    return FileResponse(archive, media_type="application/zip", filename=archive.name)

@app.post("/experiments/{experiment_id}/predict")
def predict(experiment_id: str, request: PredictionRequest):
    folder = experiment_path(experiment_id)
    path = (folder / request.checkpoint).resolve()
    if not path.is_relative_to(folder.resolve()) or not path.is_file() or path.suffix not in [".pt", ".joblib"]:
        raise HTTPException(400, "Invalid local checkpoint")
    try:
        data = np.array(request.epochs, dtype=np.float32)
        # Input must already have the experiment's documented continuous-recording filters.
        if path.suffix == ".joblib":
            import joblib
            saved = joblib.load(path)
            if saved["model"] == "LogReg-6D":
                from backend.training.checkpoints import predict_latent
                if data.ndim != 3 or data.shape[1:] != (14, 256) or not np.isfinite(data).all():
                    raise ValueError("Expected finite epochs × 14 × 256")
                probability = saved["estimator"].predict_proba(predict_latent(path.parent / saved["backbone_path"], data))[:, 1]
            else:
                probability = predict_checkpoint(path, data)
        else:
            probability = predict_checkpoint(path, data)
        return {"probability": probability.tolist(), "prediction": (probability >= .5).astype(int).tolist(), "input_contract": "pre-filtered 14 × 256 epochs", "checkpoint": request.checkpoint}
    except (ValueError, RuntimeError) as exc:
        raise HTTPException(422, str(exc)) from exc
