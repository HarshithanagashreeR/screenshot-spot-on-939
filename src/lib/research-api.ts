export const modelCatalog = [
  {
    name: "QM-AdapNet-Lite",
    type: "Hybrid quantum–classical",
    group: "quantum",
    parameters: "44",
    shared: "31",
    adaptive: "13",
    qubits: "6",
    detail: "EEGNet-8,2 · 6D bottleneck · cyclic CNOT ring",
    implementation: "PennyLane · default.qubit",
  },
  {
    name: "Unentangled-VQC",
    type: "Quantum ablation",
    group: "quantum",
    parameters: "44",
    shared: "31",
    adaptive: "13",
    qubits: "6",
    detail: "Identical variational layers without entanglement",
    implementation: "PennyLane · default.qubit",
  },
  {
    name: "MLP-Adapter-44",
    type: "Parameter-matched classical",
    group: "neural",
    parameters: "44",
    shared: "—",
    adaptive: "—",
    qubits: "—",
    detail: "6→6 nonlinear layer · pooled scalar readout",
    implementation: "PyTorch",
  },
  {
    name: "RBF-SVM-TS",
    type: "Classical baseline",
    group: "classical",
    parameters: "Fitted",
    shared: "—",
    adaptive: "—",
    qubits: "—",
    detail: "Ledoit–Wolf covariance · tangent space · RBF",
    implementation: "Scikit-learn",
  },
  {
    name: "Riemannian-TS-LogReg",
    type: "Riemannian baseline",
    group: "classical",
    parameters: "106",
    shared: "—",
    adaptive: "—",
    qubits: "—",
    detail: "Affine-invariant reference · regularized logistic regression",
    implementation: "Scikit-learn · NumPy",
  },
  {
    name: "LogReg-6D",
    type: "Latent-space baseline",
    group: "classical",
    parameters: "7",
    shared: "—",
    adaptive: "—",
    qubits: "—",
    detail: "Frozen six-dimensional features · logistic regression",
    implementation: "Scikit-learn",
  },
  {
    name: "EEGNet-EndToEnd",
    type: "Deep learning baseline",
    group: "neural",
    parameters: "2,109",
    shared: "—",
    adaptive: "—",
    qubits: "—",
    detail: "EEGNet-8,2 · supervised bottleneck · binary readout",
    implementation: "PyTorch",
  },
] as const;

export interface Validation {
  valid: boolean;
  subject_count: number;
  subjects: string[];
  channels: number;
  sampling_hz: number;
  epoch_samples: number;
  epochs: number;
  classes: number;
  label_mapping: Record<string, number>;
  recordings: {
    file: string;
    subject: string;
    condition: string;
    samples: number;
    channels?: number;
    epochs: number;
    discarded_samples: number;
    rating_available?: boolean;
    rating?: number | null;
    artifact_flags?: string[];
    flatlines?: { confirmed_segments: number; max_samples: number; channels: string[] };
  }[];
  recording_count?: number;
  expected_samples?: number;
  epoch_status?: string;
  dataset_fingerprint?: string;
  source_archive?: { name: string; bytes: number; sha256: string };
  label_provenance?: { type: string; rest: string; task: string; epoch_level_subjective_ratings: boolean };
  ratings?: {
    granularity: string;
    scale: string;
    rated_subjects: number;
    missing_subjects: string[];
    matches_documented_missing: boolean;
  };
  warnings: string[];
  checksums: Record<string, string>;
}
export interface DatasetStatus {
  available: boolean;
  dataset_id?: string;
  report?: Validation;
  message: string;
}
export interface Metrics {
  accuracy: number;
  balanced_accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  roc_auc: number | null;
  confusion_matrix: number[][];
  roc: { fpr: number[]; tpr: number[] };
}
export interface FoldResult {
  fold: number;
  model: string;
  status: string;
  metrics?: Metrics;
  per_subject?: Record<string, Metrics>;
  error?: string;
  train_subjects?: string[];
  test_subjects?: string[];
}
export interface Experiment {
  id: string;
  status: string;
  created_at: string;
  progress: number;
  message: string;
  results: FoldResult[];
  summary?: Record<string, { mean: number; std: number; folds: number }>;
  statistics?: {
    model_a: string;
    model_b: string;
    p: number;
    holm_p: number;
    significant: boolean;
  }[];
  artifacts?: string[];
  metadata?: { git_sha: string; python: string; seed: number; config: Record<string, unknown> };
}
export interface ResearchConfig {
  seed: number;
  epochs: number;
  batch_size: number;
  learning_rate: number;
  calibration_k: number;
  models: string[];
}

export const SERVICE_URL_KEY = "quantummind.service-url";

/** Why a browser cannot reach the service at this address, or null when nothing is known to block it. */
export function connectionBlocker(serviceUrl: string, pageProtocol: string): string | null {
  const url = new URL(serviceUrl);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (pageProtocol === "https:" && url.protocol === "http:" && !local)
    return "This page is served over HTTPS, so the browser blocks a plain HTTP service on another machine. Put the service behind HTTPS, or run it on this computer and use http://localhost:8000.";
  return null;
}

export function validateServiceUrl(raw: string): string {
  const url = new URL(raw);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error(
      "Use a plain HTTP or HTTPS service address without credentials or query parameters.",
    );
  return raw.replace(/\/+$/, "");
}
export async function apiRequest<T>(
  base: string,
  path: string,
  init?: RequestInit,
  timeoutMs = 30000,
): Promise<T> {
  const response = await fetch(`${base}${path}`, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const detail =
      body && typeof body === "object" && "detail" in body ? body.detail : response.statusText;
    throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
  }
  return response.json() as Promise<T>;
}
