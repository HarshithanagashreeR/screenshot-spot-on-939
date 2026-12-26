"""Build the dashboard's archived research record from genuine saved artifacts.

Read-only with respect to research evidence: it trains nothing, evaluates nothing and
writes exactly one file, src/data/research-records.json. Every value is copied from a
tracked artifact, computed by the project's own code (parameter counts, fold assignment),
or read from the verified pilot bundle. Nothing is typed in by hand.

Usage:
  PYTHONPATH=. python scripts/build_site_records.py \
      [--pilot-bundle /path/to/unzipped/QuantumMind_verified_pilot] [--archive STEW_Dataset.zip]
"""
import argparse, csv, hashlib, json, subprocess
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "data" / "research-records.json"

def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()

def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()

def source(path):
    p = ROOT / path
    return {"path": path, "sha256": sha256(p), "bytes": p.stat().st_size}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pilot-bundle", type=Path)
    ap.add_argument("--archive", type=Path)
    args = ap.parse_args()
    previous = json.loads(OUT.read_text()) if OUT.is_file() else {}

    from backend.data.stew_import import CHANNEL_NAMES
    from backend.training.protocol import read_config, validate_config, subject_folds
    from backend.models.qm_adapnet_lite import QuantumAdapter
    from backend.models.unentangled_vqc import UnentangledVQC
    from backend.models.mlp_adapter import MLPAdapter44
    from backend.models.eegnet import EEGNet
    import numpy as np

    config = read_config(ROOT / "configs" / "experiment.yaml")
    validate_config(config)

    # Dataset: tracked manifest and hash list produced by the real import.
    recordings = []
    with open(ROOT / "dataset_manifest.csv", newline="") as f:
        for r in csv.DictReader(f):
            recordings.append({
                "subject": r["subject"], "condition": r["condition"], "file": r["file"],
                "samples": int(r["samples"]), "channels": int(r["channels"]), "sampling_hz": int(r["sampling_hz"]),
                "missing_values": int(r["missing_values"]),
                "rating": int(r["rating"]) if r["rating_available"] == "True" and r["rating"] != "" else None,
                "flatline_segments": int(r["confirmed_flatline_segments"]),
                "max_flatline_samples": int(r["max_flatline_samples"]),
                "flags": [x for x in r["artifact_flags"].split(";") if x],
                "sha256": r["sha256"],
            })
    hashes = list(csv.DictReader(open(ROOT / "dataset_hashes.csv", newline="")))
    by_file = {h["file"]: h for h in hashes}
    for r in recordings:
        assert by_file[r["file"]]["sha256"] == r["sha256"], r["file"]
        r["bytes"] = int(by_file[r["file"]]["bytes"])
    subjects = sorted({r["subject"] for r in recordings})
    rated = sorted({r["subject"] for r in recordings if r["rating"] is not None})
    audit = json.loads((ROOT / "pilot_review_audit.json").read_text())
    dataset = {
        "name": "STEW (Simultaneous Task EEG Workload)",
        "validated_at": git("log", "--diff-filter=A", "--format=%cI", "--", "dataset_manifest.csv"),
        "subject_count": len(subjects), "recording_count": len(recordings),
        "channels": len(CHANNEL_NAMES), "channel_names": list(CHANNEL_NAMES),
        "sampling_hz": config["sampling_hz"], "samples_per_recording": config["recording_samples"],
        "rated_subjects": len(rated), "missing_rating_subjects": [s for s in subjects if s not in rated],
        "flatline_segments": sum(r["flatline_segments"] for r in recordings),
        "recordings_with_flatlines": sum(1 for r in recordings if r["flatline_segments"] > 0),
        "hashes_total": len(hashes),
        "hashes_verified_in_pilot_review": audit["dataset_hashes_verified"],
        "other_files": [{"file": h["file"], "sha256": h["sha256"], "bytes": int(h["bytes"]), "role": h["role"]} for h in hashes if h["role"] != "recording" and not h["file"].startswith("sub")],
        "recordings": recordings,
        "archive": previous.get("dataset", {}).get("archive"),
        "fingerprint": previous.get("dataset", {}).get("fingerprint"),
        "preprocessing": previous.get("dataset", {}).get("preprocessing"),
    }
    if args.archive:
        dataset["archive"] = {"name": args.archive.name, "bytes": args.archive.stat().st_size, "sha256": sha256(args.archive)}

    # Fold assignment: computed by the project's own splitter, not retyped.
    ids = np.array(subjects)
    folds = [{"fold": int(k) + 1, "test_subjects": [str(s) for s in te], "train_subjects": [str(s) for s in tr]}
             for k, _, _, tr, te in subject_folds(ids, seed=config["seed"])]
    held = sorted(s for f in folds for s in f["test_subjects"])
    assert held == subjects, "every subject must be held out exactly once"

    # Parameter counts: instantiated from the real model classes.
    qa, vq = QuantumAdapter().parameter_counts(), UnentangledVQC().parameter_counts()
    pc = audit["parameter_counts"]
    models = {
        "QM-AdapNet-Lite": {"total": qa["total"], "shared": qa["shared"], "adaptive": qa["adaptive"], "basis": "instantiated from backend/models/qm_adapnet_lite.py", "source": "backend/models/qm_adapnet_lite.py"},
        "Unentangled-VQC": {"total": vq["total"], "shared": vq["shared"], "adaptive": vq["adaptive"], "basis": "instantiated from backend/models/unentangled_vqc.py", "source": "backend/models/unentangled_vqc.py"},
        "MLP-Adapter-44": {"total": sum(p.numel() for p in MLPAdapter44().parameters()), "basis": "instantiated from backend/models/mlp_adapter.py", "source": "backend/models/mlp_adapter.py"},
        "EEGNet-EndToEnd": {"total": sum(p.numel() for p in EEGNet().parameters()), "basis": "instantiated from backend/models/eegnet.py", "source": "backend/models/eegnet.py"},
        "Riemannian-TS-LogReg": {"total": pc["Riemannian-TS-LogReg"]["fitted_total"], "basis": "fitted coefficients counted in the verified pilot checkpoint (105 tangent features + intercept)", "source": "backend/models/classical_baselines.py"},
        "LogReg-6D": {"total": None, "basis": "6 coefficients + 1 intercept by construction; not yet counted from a fitted checkpoint", "source": "backend/models/classical_baselines.py"},
        "RBF-SVM-TS": {"total": None, "basis": "non-parametric: support vectors are determined by fitting; no fixed count", "source": "backend/models/classical_baselines.py"},
    }

    pilot = previous.get("pilot")
    if args.pilot_bundle:
        b = args.pilot_bundle
        run = json.loads((b / "run" / "experiment.json").read_text())
        man = json.loads((b / "pilot_run_manifest.json").read_text())
        ver = json.loads((b / "pilot_verification.json").read_text())
        dataset["fingerprint"] = man["dataset_fingerprint"]
        rows = list(csv.DictReader(open(b / "preprocessing_subject_summary.csv", newline="")))
        subj = []
        for r in rows:
            cc = json.loads(r["class_counts"])
            subj.append({"subject": r["subject"], "original": int(r["original_epochs"]), "rejected": int(r["rejected_epochs"]), "usable": int(r["usable_epochs"]), "lo": cc["lo"], "hi": cc["hi"]})
        dataset["preprocessing"] = {
            "source": "preprocessing_subject_summary.csv in the verified pilot bundle",
            "source_sha256": sha256(b / "preprocessing_subject_summary.csv"),
            "original_epochs": sum(s["original"] for s in subj), "rejected_epochs": sum(s["rejected"] for s in subj),
            "usable_epochs": sum(s["usable"] for s in subj), "lo_epochs": sum(s["lo"] for s in subj), "hi_epochs": sum(s["hi"] for s in subj),
            "subjects": subj,
        }
        keep = ["epochs", "class_0", "class_1", "balanced_accuracy", "macro_f1", "roc_auc", "sensitivity", "specificity", "confusion_matrix_tn_fp_fn_tp"]
        pm = {}
        for name, m in audit["models"].items():
            pm[name] = {
                "per_subject": {s: {k: v[k] for k in keep} for s, v in m["per_subject"].items()},
                "subject_mean": m["subject_mean"],
                "pooled": {k: m["pooled_held_out"][k] for k in keep},
                "prediction_rows": m["csv_rows"], "label_mismatches": m["label_mismatches_vs_dataset"],
                "checkpoint_replay": m["checkpoint_replay"],
            }
        pilot = {
            "id": "pilot-2026-12-09", "created_at": run["created_at"], "status": run["status"],
            "git_sha": man["environment"]["git_sha"], "seed": man["environment"]["seed"],
            "training_epochs": man["environment"]["config"]["epochs"],
            "train_subjects": audit["split"]["train_subjects"], "test_subjects": audit["split"]["test_subjects"],
            "train_epochs": audit["train_epochs"], "test_epochs": audit["test_epochs"],
            "subject_overlap": len(audit["subject_overlap"]), "epoch_overlap": audit["epoch_index_overlap"],
            "models": pm, "verification": ver,
            "artifact_hashes_verified": audit["artifact_hashes_verified"],
            "quantum_circuit": {k: audit["quantum_circuit"][k] for k in ["device", "diff_method", "interface", "wires", "num_gates", "depth", "gate_types", "observables", "trainable_circuit_angles"]},
            "quantum_gradient_l1": man["preflight"]["quantum_angle_gradient_l1"],
            "environment": {"python": man["environment"]["python"], "libraries": man["environment"]["libraries"], "hardware": man["environment"]["hardware"], "quantum_backend": man["environment"]["quantum_backend"]},
            "predeclaration_sha256": man["preflight"]["predeclaration_sha256"],
            "bundle_sha256": sha256(b.parent / "QuantumMind_verified_pilot.zip") if (b.parent / "QuantumMind_verified_pilot.zip").is_file() else None,
        }

    lock = [dict(zip(("name", "version"), line.strip().split("==", 1))) for line in (ROOT / "requirements.lock").read_text().splitlines() if "==" in line and not line.startswith("#")]
    plan = "STATISTICAL_ANALYSIS_PLAN.md"
    tracked = ["dataset_manifest.csv", "dataset_hashes.csv", "pilot_review_audit.json", "configs/experiment.yaml", "requirements.lock", plan, "PILOT_PREDECLARATION.md"]
    record = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source_commit": git("rev-parse", "HEAD"),
        "sources": [source(p) for p in tracked],
        "dataset": dataset,
        "config": config,
        "plan": {"path": plan, "commit": git("log", "-1", "--format=%h", "--", plan), "frozen_at": git("log", "-1", "--format=%cI", "--", plan), "sha256": sha256(ROOT / plan)},
        "folds": folds,
        "models": models,
        "pilot": pilot,
        "lock": lock,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(record, indent=1) + "\n")
    print(f"wrote {OUT.relative_to(ROOT)}: {OUT.stat().st_size} bytes")

if __name__ == "__main__":
    main()
