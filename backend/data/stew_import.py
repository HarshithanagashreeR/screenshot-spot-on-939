"""Secure, streaming archive import for the original STEW TXT release.

Raw members are copied byte-for-byte. Only one recording is loaded for numeric
validation at a time; the full dataset is never assembled in memory here.
Import validates integrity only and never starts model training.
"""
from pathlib import Path, PurePosixPath
from datetime import datetime, timezone
import csv
import hashlib
import json
import re
import shutil
import stat
import zipfile
import numpy as np

CHANNEL_NAMES = ["AF3", "F7", "F3", "FC5", "T7", "P7", "O1", "O2", "P8", "T8", "FC6", "F4", "F8", "AF4"]
EXPECTED_SUBJECTS = tuple(range(1, 49))
EXPECTED_SAMPLES = 19200
SAMPLING_HZ = 128
EPOCH_SAMPLES = 256
MAX_ARCHIVE_BYTES = 128 * 1024**2
MAX_MEMBER_BYTES = 8 * 1024**2
MAX_UNCOMPRESSED_BYTES = 512 * 1024**2
RECORDING_NAME = re.compile(r"sub(\d{2})_(lo|hi)\.txt")
DOCUMENTED_MISSING_RATINGS = ("05", "24", "42")


class DatasetImportError(ValueError):
    """A clear, user-correctable dataset archive discrepancy."""


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        while chunk := source.read(1024 * 1024):
            digest.update(chunk)
    return digest.hexdigest()


def write_json(path: Path, value) -> None:
    path.write_text(json.dumps(value, indent=2, allow_nan=False), encoding="utf-8")


def _safe_members(archive: zipfile.ZipFile) -> dict[str, zipfile.ZipInfo]:
    members = {}
    uncompressed = 0
    for info in archive.infolist():
        path = PurePosixPath(info.filename)
        if info.is_dir():
            continue
        if path.is_absolute() or ".." in path.parts or "\\" in info.filename:
            raise DatasetImportError(f"Unsafe archive path: {info.filename}")
        name = path.name
        if name != "ratings.txt" and not RECORDING_NAME.fullmatch(name):
            raise DatasetImportError(f"Unexpected file in STEW archive: {info.filename}")
        if name in members:
            raise DatasetImportError(f"Duplicate archive member: {name}")
        if info.flag_bits & 1:
            raise DatasetImportError("Encrypted STEW archives are not supported; upload the decrypted original ZIP")
        if stat.S_ISLNK(info.external_attr >> 16):
            raise DatasetImportError(f"Symbolic links are not accepted: {info.filename}")
        if info.file_size > MAX_MEMBER_BYTES:
            raise DatasetImportError(f"Recording is unexpectedly large: {name}")
        uncompressed += info.file_size
        if uncompressed > MAX_UNCOMPRESSED_BYTES:
            raise DatasetImportError("Expanded archive exceeds the 512 MiB safety limit")
        members[name] = info
    expected = {f"sub{subject:02d}_{condition}.txt" for subject in EXPECTED_SUBJECTS for condition in ("lo", "hi")}
    missing = sorted(expected - members.keys())
    extra = sorted(members.keys() - expected - {"ratings.txt"})
    if missing or extra or "ratings.txt" not in members:
        details = []
        if missing:
            details.append(f"missing recordings: {', '.join(missing)}")
        if extra:
            details.append(f"unexpected recordings: {', '.join(extra)}")
        if "ratings.txt" not in members:
            details.append("ratings.txt is required")
        raise DatasetImportError("Incomplete STEW archive; " + "; ".join(details))
    return members


def _extract_members(archive: zipfile.ZipFile, members: dict[str, zipfile.ZipInfo], folder: Path) -> dict[str, str]:
    checksums = {}
    for name, info in sorted(members.items()):
        digest = hashlib.sha256()
        with archive.open(info, "r") as source, (folder / name).open("xb") as target:
            while chunk := source.read(1024 * 1024):
                digest.update(chunk)
                target.write(chunk)
        checksums[name] = digest.hexdigest()
    return checksums


def _parse_ratings(path: Path) -> dict:
    ratings = {}
    with path.open("r", encoding="utf-8-sig", newline="") as source:
        for line_number, line in enumerate(source, 1):
            if not line.strip():
                continue
            parts = [part.strip() for part in line.split(",")]
            if len(parts) != 3:
                raise DatasetImportError(f"ratings.txt line {line_number}: expected subject, rest rating, task rating")
            try:
                subject_number, rest, task = [int(part) for part in parts]
            except ValueError as exc:
                raise DatasetImportError(f"ratings.txt line {line_number}: values must be integers") from exc
            subject = f"{subject_number:02d}"
            if subject_number not in EXPECTED_SUBJECTS:
                raise DatasetImportError(f"ratings.txt line {line_number}: unknown subject {subject_number}")
            if subject in ratings:
                raise DatasetImportError(f"ratings.txt contains duplicate subject {subject}")
            if not (1 <= rest <= 9 and 1 <= task <= 9):
                raise DatasetImportError(f"ratings.txt line {line_number}: ratings must be on the 1–9 scale")
            ratings[subject] = {"lo": rest, "hi": task}
    expected_subjects = {f"{subject:02d}" for subject in EXPECTED_SUBJECTS}
    missing = sorted(expected_subjects - ratings.keys())
    if not ratings:
        raise DatasetImportError("ratings.txt contains no ratings")
    return {
        "granularity": "recording-level ordinal self-report; not epoch-level",
        "scale": "1–9",
        "rated_subjects": len(ratings),
        "missing_subjects": missing,
        "documented_missing_subjects": list(DOCUMENTED_MISSING_RATINGS),
        "matches_documented_missing": tuple(missing) == DOCUMENTED_MISSING_RATINGS,
        "values": ratings,
    }


def _flatline_summary(raw: np.ndarray) -> dict:
    maximum_by_channel = np.ones(raw.shape[1], dtype=int)
    confirmed_by_channel = np.zeros(raw.shape[1], dtype=int)
    brief_segments = 0
    for channel in range(raw.shape[1]):
        equal = (np.diff(raw[:, channel]) == 0).astype(np.int8)
        padded = np.concatenate(([0], equal, [0]))
        starts = np.flatnonzero(np.diff(padded) == 1)
        ends = np.flatnonzero(np.diff(padded) == -1)
        lengths = ends - starts + 1
        if len(lengths):
            maximum_by_channel[channel] = int(lengths.max())
            confirmed_by_channel[channel] = int((lengths >= 10).sum())
            brief_segments += int(((lengths >= 5) & (lengths < 10)).sum())
    return {
        "confirmed_segments": int(confirmed_by_channel.sum()),
        "brief_quantization_segments": brief_segments,
        "max_samples": int(maximum_by_channel.max()),
        "channels": [CHANNEL_NAMES[index] for index, value in enumerate(confirmed_by_channel) if value],
        "max_samples_by_channel": dict(zip(CHANNEL_NAMES, maximum_by_channel.tolist())),
    }


def inspect_recording(path: Path) -> dict:
    try:
        raw = np.loadtxt(path, dtype=np.float64, ndmin=2)
    except (ValueError, OSError, UnicodeError) as exc:
        raise DatasetImportError(f"{path.name}: malformed numeric recording ({exc})") from exc
    if raw.shape[1] != len(CHANNEL_NAMES):
        raise DatasetImportError(f"{path.name}: expected 14 channels, found {raw.shape[1]}")
    missing_values = int((~np.isfinite(raw)).sum())
    if missing_values:
        raise DatasetImportError(f"{path.name}: contains {missing_values} NaN or infinite values")
    if raw.shape[0] != EXPECTED_SAMPLES:
        raise DatasetImportError(f"{path.name}: expected {EXPECTED_SAMPLES} samples, found {raw.shape[0]}")
    flatlines = _flatline_summary(raw)
    flags = []
    if flatlines["confirmed_segments"]:
        flags.append("confirmed_flatline_run_at_least_10_samples")
    if flatlines["brief_quantization_segments"]:
        flags.append("brief_quantization_hold_5_to_9_samples")
    if np.any(raw.std(axis=0) == 0):
        flags.append("zero_variance_channel")
    return {
        "file": path.name,
        "samples": int(raw.shape[0]),
        "channels": int(raw.shape[1]),
        "bytes": path.stat().st_size,
        "missing_values": missing_values,
        "duplicate_consecutive_rows": int(np.all(np.diff(raw, axis=0) == 0, axis=1).sum()),
        "epochs": int(raw.shape[0] // EPOCH_SAMPLES),
        "discarded_samples": int(raw.shape[0] % EPOCH_SAMPLES),
        "duration_seconds_at_documented_rate": float(raw.shape[0] / SAMPLING_HZ),
        "channel_std": dict(zip(CHANNEL_NAMES, raw.std(axis=0).tolist())),
        "channel_peak_to_peak": dict(zip(CHANNEL_NAMES, np.ptp(raw, axis=0).tolist())),
        "flatlines": flatlines,
        "artifact_flags": flags,
        "artifact_policy": "Descriptive integrity flags only; no epoch rejected and no channel interpolated during import",
    }


def _write_csvs(folder: Path, recordings: list[dict], checksums: dict[str, str]) -> None:
    fields = ["subject", "condition", "file", "samples", "channels", "sampling_hz", "sampling_rate_provenance", "missing_values", "rating_available", "rating", "confirmed_flatline_segments", "max_flatline_samples", "artifact_flags", "sha256"]
    with (folder / "dataset_manifest.csv").open("w", newline="", encoding="utf-8") as target:
        writer = csv.DictWriter(target, fieldnames=fields, lineterminator="\n")
        writer.writeheader()
        for recording in recordings:
            writer.writerow({
                "subject": recording["subject"], "condition": recording["condition"], "file": recording["file"],
                "samples": recording["samples"], "channels": recording["channels"], "sampling_hz": SAMPLING_HZ,
                "sampling_rate_provenance": "STEW publication/documentation; absent from TXT headers",
                "missing_values": recording["missing_values"], "rating_available": recording["rating_available"],
                "rating": "" if recording["rating"] is None else recording["rating"],
                "confirmed_flatline_segments": recording["flatlines"]["confirmed_segments"],
                "max_flatline_samples": recording["flatlines"]["max_samples"],
                "artifact_flags": ";".join(recording["artifact_flags"]), "sha256": recording["sha256"],
            })
    with (folder / "dataset_hashes.csv").open("w", newline="", encoding="utf-8") as target:
        writer = csv.DictWriter(target, fieldnames=["file", "sha256", "bytes", "role"], lineterminator="\n")
        writer.writeheader()
        for name, checksum in sorted(checksums.items()):
            role = "generated_manifest" if name == "manifest.json" else "ratings" if name == "ratings.txt" else "raw_recording"
            writer.writerow({"file": name, "sha256": checksum, "bytes": (folder / name).stat().st_size, "role": role})


def import_stew_archive(archive_path: Path, folder: Path, source_name: str = "STEW_Dataset.zip") -> dict:
    """Validate and import an original ZIP into a new private dataset folder."""
    if not archive_path.is_file():
        raise DatasetImportError(f"Dataset archive not found: {archive_path}")
    if archive_path.stat().st_size > MAX_ARCHIVE_BYTES:
        raise DatasetImportError("ZIP exceeds the 128 MiB upload limit; use a local research-server import")
    folder.parent.mkdir(parents=True, exist_ok=True)
    temporary = folder.parent / f".{folder.name}.importing"
    if temporary.exists():
        shutil.rmtree(temporary)
    temporary.mkdir()
    try:
        with zipfile.ZipFile(archive_path) as archive:
            bad_member = archive.testzip()
            if bad_member:
                raise DatasetImportError(f"ZIP CRC validation failed for {bad_member}")
            members = _safe_members(archive)
            checksums = _extract_members(archive, members, temporary)
        ratings = _parse_ratings(temporary / "ratings.txt")
        recordings = []
        seen_signal_hashes = {}
        for subject_number in EXPECTED_SUBJECTS:
            subject = f"{subject_number:02d}"
            for condition in ("lo", "hi"):
                name = f"sub{subject}_{condition}.txt"
                if checksums[name] in seen_signal_hashes:
                    raise DatasetImportError(f"Identical recording contents: {name} and {seen_signal_hashes[checksums[name]]}")
                seen_signal_hashes[checksums[name]] = name
                record = inspect_recording(temporary / name)
                record.update({
                    "subject": subject, "condition": condition, "condition_label": 0 if condition == "lo" else 1,
                    "rating_available": subject in ratings["values"], "rating": ratings["values"].get(subject, {}).get(condition),
                    "sha256": checksums[name],
                })
                recordings.append(record)
        manifest = {
            "sampling_hz": SAMPLING_HZ,
            "channel_names": CHANNEL_NAMES,
            "label_mapping": {"lo": 0, "hi": 1},
            "label_provenance": "experimental-condition proxy: rest versus SIMKAP task; not epoch-level subjective workload",
            "recordings": [{"file": record["file"], "subject": record["subject"], "condition": record["condition"]} for record in recordings],
        }
        write_json(temporary / "manifest.json", manifest)
        checksums["manifest.json"] = sha256_file(temporary / "manifest.json")
        raw_fingerprint = hashlib.sha256(json.dumps({name: value for name, value in sorted(checksums.items()) if name != "manifest.json"}, sort_keys=True).encode()).hexdigest()
        warnings = [
            "Sampling frequency, channel order, and physical units come from STEW documentation, not TXT headers.",
            "The lo/hi outcomes are experimental-condition proxy labels, not direct epoch-level subjective workload ratings.",
            "Subjects without ratings remain eligible for condition-proxy analysis but must be excluded, not imputed, in rating-dependent analyses.",
            "Artifact flags are descriptive; import performs no epoch rejection, channel interpolation, filtering, or model training.",
        ]
        if not ratings["matches_documented_missing"]:
            warnings.append(f"Missing ratings differ from documented subjects {list(DOCUMENTED_MISSING_RATINGS)}: observed {ratings['missing_subjects']}")
        report = {
            "valid": True,
            "format": "STEW original numeric TXT ZIP",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "source_archive": {"name": Path(source_name).name, "bytes": archive_path.stat().st_size, "sha256": sha256_file(archive_path)},
            "dataset_fingerprint": raw_fingerprint,
            "subjects": [f"{subject:02d}" for subject in EXPECTED_SUBJECTS],
            "subject_count": len(EXPECTED_SUBJECTS),
            "recording_count": len(recordings),
            "channels": len(CHANNEL_NAMES), "channel_names": CHANNEL_NAMES,
            "sampling_hz": SAMPLING_HZ,
            "sampling_verification": "Documented 128 Hz; not independently encoded in raw TXT files",
            "expected_samples": EXPECTED_SAMPLES,
            "epoch_samples": EPOCH_SAMPLES,
            "epochs": sum(record["epochs"] for record in recordings),
            "epoch_status": "Potential non-overlapping 2 s epochs before artifact rejection; none extracted during import",
            "classes": 2, "label_mapping": {"lo": 0, "hi": 1},
            "label_provenance": {"type": "experimental_condition_proxy", "rest": "lo", "task": "hi", "epoch_level_subjective_ratings": False},
            "ratings": ratings,
            "recordings": recordings,
            "checksums": checksums,
            "discrepancies": [],
            "warnings": warnings,
            "training_started": False,
        }
        _write_csvs(temporary, recordings, checksums)
        write_json(temporary / "dataset_integrity_report.json", report)
        temporary.replace(folder)
        return report
    except (zipfile.BadZipFile, NotImplementedError) as exc:
        if temporary.exists():
            shutil.rmtree(temporary)
        raise DatasetImportError(f"Invalid or unsupported ZIP archive: {exc}") from exc
    except Exception:
        if temporary.exists():
            shutil.rmtree(temporary)
        raise
