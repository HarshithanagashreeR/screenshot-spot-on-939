"""Fixed, label-blind offline STEW processing; no fitted population statistics."""
import numpy as np
from scipy.signal import butter, sosfiltfilt
from backend.data.stew_import import CHANNEL_NAMES


def preprocess_recording(raw, config):
    if raw.ndim != 2 or raw.shape[1] != 14 or not np.isfinite(raw).all():
        raise ValueError('Expected finite samples × 14 channels')
    if len(raw) != config.get('recording_samples', 19200):
        raise ValueError('Recording sample count differs from declared protocol')
    if config['sampling_hz'] != 128 or config['epoch_seconds'] != 2:
        raise ValueError('Approved protocol requires 128 Hz and 2 s epochs')
    if list(config['bandpass']) != [1.0, 45.0] or config.get('notch_hz') is not None:
        raise ValueError('Approved filtering requires 1–45 Hz with no notch')
    if config.get('artifact_policy') != 'flatlines_only' or config.get('flatline_samples') != 10:
        raise ValueError('Approved artifact rule requires flatlines_only and 10 samples')
    length = 256
    count = len(raw) // length
    rejected = np.zeros(count, dtype=bool)
    runs = []
    for channel in range(14):
        equal = np.diff(raw[:, channel]) == 0
        edges = np.diff(np.r_[False, equal, False].astype(int))
        for start, end in zip(np.flatnonzero(edges == 1), np.flatnonzero(edges == -1)):
            # Equal differences [start,end) represent samples [start,end] inclusive.
            if end - start + 1 >= 10:
                first, last = int(start // length), int(end // length)
                rejected[first:min(last + 1, count)] = True
                runs.append({'channel': CHANNEL_NAMES[channel], 'start_sample': int(start), 'end_sample_inclusive': int(end), 'samples': int(end-start+1)})
    demeaned = raw - raw.mean(axis=0, keepdims=True)
    filtered = sosfiltfilt(butter(4, [1, 45], btype='bandpass', fs=128, output='sos'), demeaned, axis=0)
    epochs = filtered[:count*length].reshape(count, length, 14).transpose(0, 2, 1)
    retained = np.flatnonzero(~rejected)
    std = raw.std(axis=0)
    quality = [{'channel': name, 'std': float(std[i]), 'peak_to_peak': float(np.ptp(raw[:, i])), 'zero_variance': bool(std[i] == 0), 'confirmed_flatline_runs': sum(r['channel'] == name for r in runs)} for i, name in enumerate(CHANNEL_NAMES)]
    report = {'original_epochs': count, 'rejected_epochs': int(rejected.sum()), 'usable_epochs': len(retained), 'rejection_reasons': {'confirmed_raw_flatline_at_least_10_samples': int(rejected.sum())}, 'rejected_epoch_indices': np.flatnonzero(rejected).tolist(), 'retained_epoch_indices': retained.tolist(), 'flatline_runs': runs, 'channel_quality': quality, 'discarded_tail_samples': len(raw) % length, 'amplitude_rejection': False, 'channel_repair': False}
    return epochs[retained].astype(np.float32), retained, report
