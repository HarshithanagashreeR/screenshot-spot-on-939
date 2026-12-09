import argparse
import json
from pathlib import Path
from backend.evaluation.audit import audit

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--experiment", required=True, type=Path)
    parser.add_argument("--dataset", type=Path)
    args = parser.parse_args()
    print(json.dumps(audit(args.experiment, args.dataset), indent=2))
