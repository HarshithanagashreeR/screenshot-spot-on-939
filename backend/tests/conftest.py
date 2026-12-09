"""SYNTHETIC SOFTWARE UNIT FIXTURES ONLY. Not STEW or scientific evidence."""
import json
import numpy as np
import pytest
from backend.training.protocol import read_config
from backend.data.stew_import import CHANNEL_NAMES

@pytest.fixture(scope="session")
def config():
    c = read_config()
    c.update(epochs=1, batch_size=96, recording_samples=256)
    return c

@pytest.fixture(scope="session")
def synthetic_dataset(tmp_path_factory):
    root = tmp_path_factory.mktemp("synthetic-software-unit-fixture")
    rng = np.random.default_rng(42)
    recordings = []
    for subject in range(48):
        for condition in ["lo", "hi"]:
            name = f"unit-{subject:02d}-{condition}.txt"
            x = rng.normal(size=(256, 14))
            np.savetxt(root / name, x)
            recordings.append({"file": name, "subject": f"unit-{subject:02d}", "condition": condition})
    manifest = {"sampling_hz": 128, "channel_names": CHANNEL_NAMES, "label_mapping": {"lo": 0, "hi": 1}, "recordings": recordings}
    (root / "manifest.json").write_text(json.dumps(manifest))
    return root
