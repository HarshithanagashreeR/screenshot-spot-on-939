"""Full synthetic SOFTWARE test: actual fitting, not a scientific experiment."""
import json
import numpy as np
import pytest
from backend.training.engine import execute
from backend.evaluation.audit import audit
from backend.training.checkpoints import predict_checkpoint
from backend.data.stew import load_dataset

@pytest.fixture(scope="module")
def software_run(synthetic_dataset, config, tmp_path_factory):
    output = tmp_path_factory.mktemp("synthetic-unit-training") / "qm-unit-test"
    state = execute(synthetic_dataset, output, config)
    return output, state, synthetic_dataset, config

def test_genuine_training_all_seven_models_software_only(software_run):
    output, state, _, _ = software_run
    failures = [(r["model"], r.get("error")) for r in state["results"] if r["status"] == "failed"]
    assert state["status"] == "completed", failures
    assert len(state["results"]) == 56
    assert len(list(output.rglob("*-predictions.npz"))) == 56
    assert len(state["summary"]) == 7
    assert len(state["statistics"]) == 21

def test_scientific_audit_consistency_software_only(software_run):
    output, _, dataset, _ = software_run
    report = audit(output, dataset)
    assert report["passed"] and report["source_labels_verified"]
    assert report["verified_prediction_files"] == 56

def test_all_checkpoint_predictions_match_saved_arrays(software_run):
    output, state, dataset, config = software_run
    data = load_dataset(dataset, config)
    for result in state["results"][:7]:
        name = result["model"]
        folder = output / f"fold-{result['fold']:02d}"
        filename = "backbone.pt" if name == "EEGNet-EndToEnd" else f"{name}.pt" if name in ["QM-AdapNet-Lite", "Unentangled-VQC", "MLP-Adapter-44"] else f"{name}.joblib"
        with np.load(folder / f"{name}-predictions.npz", allow_pickle=False) as saved:
            lookup = dict(zip(data.sample_ids, range(len(data.x))))
            x = data.x[[lookup[s] for s in saved["sample_ids"]]]
            probability = predict_checkpoint(folder / filename, x)
            np.testing.assert_allclose(probability, saved["probability"], rtol=1e-5, atol=1e-6)

def test_audit_rejects_fabricated_metric(software_run):
    output, state, _, _ = software_run
    path = output / "experiment.json"
    original = path.read_text()
    altered = json.loads(original)
    altered["results"][0]["metrics"]["accuracy"] += .1
    path.write_text(json.dumps(altered))
    try:
        with pytest.raises(ValueError, match="Metric mismatch"):
            audit(output)
    finally:
        path.write_text(original)
