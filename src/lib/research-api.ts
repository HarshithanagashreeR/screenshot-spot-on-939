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
    parameters: "Computed",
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
    epochs: number;
    discarded_samples: number;
  }[];
  warnings: string[];
  checksums: Record<string, string>;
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
export async function apiRequest<T>(base: string, path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${base}${path}`, { ...init, signal: AbortSignal.timeout(30000) });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const detail =
      body && typeof body === "object" && "detail" in body ? body.detail : response.statusText;
    throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
  }
  return response.json() as Promise<T>;
}
