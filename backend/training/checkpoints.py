"""Save and reload only locally generated checkpoints; never deserialize untrusted files."""
from pathlib import Path
import joblib
import numpy as np
import torch
from backend.models.eegnet import EEGNet
from backend.models.qm_adapnet_lite import QuantumAdapter
from backend.models.unentangled_vqc import UnentangledVQC
from backend.models.mlp_adapter import MLPAdapter44
from backend.preprocessing.riemann import covariances

ADAPTERS = {"QM-AdapNet-Lite": QuantumAdapter, "Unentangled-VQC": UnentangledVQC, "MLP-Adapter-44": MLPAdapter44}

def save_neural(path, model, name, channel_mean, channel_std, backbone=None, latent_mean=None, latent_std=None):
    state = {"model": name, "state_dict": model.state_dict(), "channel_mean": torch.as_tensor(channel_mean), "channel_std": torch.as_tensor(channel_std)}
    if backbone is not None:
        state["backbone"] = backbone.state_dict()
        state["latent_mean"] = torch.as_tensor(latent_mean)
        state["latent_std"] = torch.as_tensor(latent_std)
    torch.save(state, path)

def predict_checkpoint(path: Path, x):
    if x.ndim != 3 or x.shape[1:] != (14, 256) or not np.isfinite(x).all():
        raise ValueError("Expected finite epochs × 14 channels × 256 samples")
    if path.suffix == ".joblib":
        saved = joblib.load(path)
        if saved["model"] == "LogReg-6D":
            features = predict_latent(path.parent / saved["backbone_path"], x)
        else:
            features = covariances(x)
        return saved["estimator"].predict_proba(features)[:, 1]
    saved = torch.load(path, map_location="cpu", weights_only=True)
    data = torch.tensor(x, dtype=torch.float32)
    data = (data - saved["channel_mean"]) / saved["channel_std"]
    if saved["model"] == "EEGNet-EndToEnd":
        model = EEGNet()
        model.load_state_dict(saved["state_dict"])
        model.eval()
        with torch.no_grad():
            return torch.sigmoid(model(data)).numpy()
    backbone = EEGNet()
    backbone.load_state_dict(saved["backbone"])
    backbone.freeze()
    model = ADAPTERS[saved["model"]]()
    model.load_state_dict(saved["state_dict"])
    model.eval()
    with torch.no_grad():
        latent = (backbone.encode(data) - saved["latent_mean"]) / saved["latent_std"]
        return torch.sigmoid(model(latent)).numpy()

def predict_latent(path, x):
    saved = torch.load(path, map_location="cpu", weights_only=True)
    model = EEGNet()
    model.load_state_dict(saved["state_dict"])
    model.freeze()
    data = (torch.tensor(x, dtype=torch.float32) - saved["channel_mean"]) / saved["channel_std"]
    with torch.no_grad():
        return model.encode(data).numpy()
