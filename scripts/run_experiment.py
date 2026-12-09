"""Run from repository root: python -m scripts.run_experiment --dataset /path --output /path"""
import argparse
from pathlib import Path
from datetime import datetime, timezone
import uuid
from backend.training.engine import execute
from backend.training.protocol import read_config

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path.home() / "quantummind-data" / "experiments")
    parser.add_argument("--config", type=Path, default=Path("configs/experiment.yaml"))
    args = parser.parse_args()
    identifier = "qm-" + datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S") + "-" + uuid.uuid4().hex[:8]
    state = execute(args.dataset, args.output / identifier, read_config(args.config))
    print(state["id"], state["status"], state["message"])
    if state["status"] != "completed":
        raise SystemExit(1)

if __name__ == "__main__":
    main()
