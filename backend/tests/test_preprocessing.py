"""Synthetic software tests for explicit approved preprocessing rules."""
import json
import shutil
import numpy as np
import pytest
from backend.preprocessing.stew import preprocess_recording
from backend.data.stew import load_dataset
from backend.training.protocol import read_config


def config(samples=512):
    return {**read_config(), 'recording_samples': samples}


def signal():
    return np.random.default_rng(42).normal(size=(512, 14))


def test_deterministic_nonoverlapping_256_sample_epochs():
    raw = signal()
    a, ids, report = preprocess_recording(raw, config())
    b, other, _ = preprocess_recording(raw, config())
    assert a.shape == (2, 14, 256)
    np.testing.assert_array_equal(a, b)
    np.testing.assert_array_equal(ids, [0, 1])
    np.testing.assert_array_equal(ids, other)
    assert report['original_epochs'] == 2


def test_ten_sample_run_rejected():
    raw = signal(); raw[100:110, 2] = 3
    _, ids, report = preprocess_recording(raw, config())
    assert ids.tolist() == [1]
    assert report['rejected_epochs'] == 1
    assert report['rejection_reasons']['confirmed_raw_flatline_at_least_10_samples'] == 1


def test_nine_sample_run_not_rejected():
    raw = signal(); raw[100:109, 2] = 3
    _, ids, _ = preprocess_recording(raw, config())
    assert ids.tolist() == [0, 1]


def test_run_crossing_epoch_boundary_rejects_both():
    raw = signal(); raw[251:261, 0] = 3
    epochs, _, report = preprocess_recording(raw, config())
    assert len(epochs) == 0
    assert report['rejected_epoch_indices'] == [0, 1]


def test_amplitude_is_not_rejection_rule():
    raw = signal(); raw[100, 0] = 1e6
    _, _, report = preprocess_recording(raw, config())
    assert report['usable_epochs'] == 2
    assert report['amplitude_rejection'] is False


def test_channel_quality_without_repair():
    raw = signal(); raw[:, 0] = 7
    _, _, report = preprocess_recording(raw, config())
    assert report['channel_quality'][0]['channel'] == 'AF3'
    assert report['channel_quality'][0]['zero_variance'] is True
    assert report['channel_repair'] is False


def test_approved_highpass_only():
    with pytest.raises(ValueError, match='1–45'):
        preprocess_recording(signal(), {**config(), 'bandpass': [0.5, 45]})


def test_no_notch():
    with pytest.raises(ValueError, match='no notch'):
        preprocess_recording(signal(), {**config(), 'notch_hz': 50})


def test_128_hz_only():
    with pytest.raises(ValueError, match='128 Hz'):
        preprocess_recording(signal(), {**config(), 'sampling_hz': 256})


def test_channel_order_rejected(synthetic_dataset, config, tmp_path):
    root = tmp_path / 'copy'; shutil.copytree(synthetic_dataset, root)
    manifest = json.loads((root/'manifest.json').read_text())
    manifest['channel_names'].reverse()
    (root/'manifest.json').write_text(json.dumps(manifest))
    with pytest.raises(ValueError, match='ordering'):
        load_dataset(root, config)


def test_no_rating_imputation_and_zero_calibration(synthetic_dataset, config):
    data = load_dataset(synthetic_dataset, config)
    assert data.report['ratings']['values'] == {}
    assert data.report['label_provenance']['type'] == 'experimental_condition_proxy'
    assert all(row['calibration_k'] == 0 and row['test_availability'] for row in data.report['subject_summaries'])
