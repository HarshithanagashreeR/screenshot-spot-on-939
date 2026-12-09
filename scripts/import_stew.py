"""Import the original STEW ZIP without training: python -m scripts.import_stew --archive /path/STEW_Dataset.zip"""
import argparse
import json
from pathlib import Path
import uuid
from backend.data.stew_import import DatasetImportError, import_stew_archive


def main():
    parser = argparse.ArgumentParser(description="Validate and preserve the original STEW ZIP; no model training")
    parser.add_argument("--archive", type=Path, required=True)
    parser.add_argument("--data-root", type=Path, default=Path.home() / "quantummind-data")
    parser.add_argument("--set-active", action="store_true", help="Make the validated import available to the local research service")
    args = parser.parse_args()
    folder = args.data_root / "datasets" / str(uuid.uuid4())
    try:
        report = import_stew_archive(args.archive, folder, args.archive.name)
    except DatasetImportError as exc:
        raise SystemExit(f"Dataset import failed: {exc}") from exc
    if args.set_active:
        args.data_root.mkdir(parents=True, exist_ok=True)
        (args.data_root / "active-dataset.json").write_text(json.dumps({"folder": str(folder), "report": report}, indent=2))
    print(json.dumps({"folder": str(folder), "subjects": report["subject_count"], "recordings": report["recording_count"], "rated_subjects": report["ratings"]["rated_subjects"], "missing_ratings": report["ratings"]["missing_subjects"], "training_started": False}, indent=2))


if __name__ == "__main__":
    main()
