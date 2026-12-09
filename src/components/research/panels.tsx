import { useState } from "react";
import {
  Check,
  Copy,
  Database,
  Download,
  FileCheck2,
  FileCode2,
  FolderArchive,
  Info,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  Line,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  modelCatalog,
  type Experiment,
  type ResearchConfig,
  type Validation,
} from "@/lib/research-api";
import { CircuitDiagram, EmptyResults, ModelTable } from "./overview";

export function DatasetPanel({
  validation,
  onUpload,
  connected,
}: {
  validation: Validation | null;
  onUpload: () => void;
  connected: boolean;
}) {
  return (
    <>
      <div className="research-banner">
        <Info size={18} />
        <div>
          <div className="banner-title">
            STEW · Subject-independent cognitive workload classification
          </div>
          <p className="banner-copy">
            Supply the original STEW ZIP or numeric recordings with an explicit subject and condition
            manifest. Files are never committed to the source repository.
          </p>
        </div>
      </div>
      {!validation ? (
        <EmptyResults
          title="No dataset validated"
          description={
            connected
              ? "Upload manifest.json together with the real STEW recording files. Subject counts, labels, and file checksums will be validated by the research service."
              : "Connect the Python research service, then upload manifest.json and the real STEW recording files."
          }
          action={
            <Button onClick={onUpload}>
              <Database />
              {connected ? "Upload & validate dataset" : "Connect research service"}
            </Button>
          }
        />
      ) : (
        <>
          <div className="stats-row">
            {[
              ["Verified subjects", validation.subject_count],
              ["Original recordings", validation.recording_count ?? validation.recordings.length],
              ["Rated subjects", validation.ratings?.rated_subjects ?? "Not supplied"],
              ["Potential 2 s epochs", validation.epochs],
            ].map(([label, value]) => (
              <div key={label} className="stat-card">
                <div className="stat-label">{label}</div>
                <div className="stat-value">{typeof value === "number" ? value.toLocaleString() : value}</div>
                <div className="stat-note">
                  <Check />
                  Validated from uploaded files
                </div>
              </div>
            ))}
          </div>
          {validation.label_provenance && validation.ratings && (
            <div className="research-banner">
              <ShieldCheck size={18} />
              <div>
                <div className="banner-title">Condition-proxy labels · ratings kept separate</div>
                <p className="banner-copy">
                  lo = rest and hi = SIMKAP task. These are not epoch-level subjective workload
                  ratings. Missing ratings: {validation.ratings.missing_subjects.join(", ") || "none"};
                  those subjects remain in condition-proxy analysis but cannot enter rating-dependent analysis.
                </p>
              </div>
              <span className="banner-tag">NO RATING IMPUTATION</span>
            </div>
          )}
          {validation.epoch_status && <p className="field-note">{validation.epoch_status}</p>}
          <div className="section-head">
            <h2>Recording-level integrity</h2>
            <span className="badge green">
              <FileCheck2 size={12} />
              Structure passed · no cleaning applied
            </span>
          </div>
          <div className="panel table-wrap">
            <table className="research-table">
              <thead>
                <tr>
                  <th>Recording</th>
                  <th>Subject</th>
                  <th>Condition</th>
                  <th>Samples</th>
                  <th>Channels</th>
                  <th>Rating</th>
                  <th>Integrity flags</th>
                </tr>
              </thead>
              <tbody>
                {validation.recordings.map((r) => (
                  <tr key={r.file}>
                    <td className="mono">{r.file}</td>
                    <td>{r.subject}</td>
                    <td>{r.condition}</td>
                    <td>{r.samples.toLocaleString()}</td>
                    <td>{r.channels ?? validation.channels}</td>
                    <td>{r.rating_available ? r.rating : "Missing"}</td>
                    <td>{r.artifact_flags?.length ? r.artifact_flags.join("; ") : "None flagged"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <section className="doc-section">
            <h2>Label mapping & subject identifiers</h2>
            <p>
              {Object.entries(validation.label_mapping)
                .map(([key, value]) => `${key} → ${value}`)
                .join(" · ")}
            </p>
            <p className="mono">{validation.subjects.join(", ")}</p>
          </section>
          <section className="doc-section">
            <h2>Dataset checksum manifest</h2>
            <div className="table-wrap">
              <table className="research-table">
                <thead>
                  <tr>
                    <th>File</th>
                    <th>SHA-256</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(validation.checksums).map(([file, checksum]) => (
                    <tr key={file}>
                      <td>{file}</td>
                      <td className="mono">{checksum}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          {validation.warnings.map((w) => (
            <p key={w} className="field-note">
              {w}
            </p>
          ))}
        </>
      )}
      <section className="doc-section">
        <h2>Manifest requirements</h2>
        <p>
          The original ZIP must contain ratings.txt and sub01–sub48 recordings with both _lo and
          _hi suffixes, exactly 19,200 samples and 14 channels each. Alternatively, a custom manifest
          requires 48 subject identifiers, a declared 128 Hz sample rate, and two explicit condition
          labels. Raw files are preserved byte-for-byte outside source control.
        </p>
      </section>
      <section className="doc-section">
        <h2>Preprocessing specification</h2>
        <p>
          Fourth-order 0.5–45 Hz Butterworth bandpass and 50 Hz notch are applied within each
          continuous recording. Non-overlapping 256-sample epochs are extracted; incomplete tails
          are discarded. Channel scaling, latent normalization, and tangent-space references use
          training subjects only.
        </p>
      </section>
    </>
  );
}
export function ModelsPanel() {
  return (
    <>
      <ModelTable detailed />
      <div className="results-grid">
        <section className="doc-section">
          <h2>Exact parameter allocation</h2>
          <p>
            <strong>Quantum adapters · 44:</strong> 24 RY/RZ rotation angles + 6 encoding gains + 1
            shared offset = 31 shared. 6 encoding shifts + 6 readout weights + 1 bias = 13 adaptive.
          </p>
          <p>
            <strong>MLP adapter · 44:</strong> a 6→6 affine layer (36 weights + 6 biases), nonlinear
            pooling, and 2 scalar output parameters.
          </p>
          <p>
            Gate allocation is an explicit instantiation of the brief, not a reproduction of an
            unspecified original circuit.
          </p>
        </section>
        <section className="doc-section">
          <h2>Six-qubit circuit schematic</h2>
          <CircuitDiagram />
          <p>
            default.qubit · analytic expectations · differentiable statevector simulation. The
            ablation removes all CNOT operations.
          </p>
        </section>
      </div>
      <div className="research-banner">
        <ShieldCheck size={18} />
        <div>
          <div className="banner-title">Backbone pretraining is confined to each training fold</div>
          <p className="banner-copy">
            No pretrained checkpoint was supplied. EEGNet-8,2 and its six-dimensional bottleneck are
            trained on the 42 training subjects, then frozen for adapter fitting. Held-out subjects
            never enter backbone training.
          </p>
        </div>
      </div>
    </>
  );
}
export function ExperimentPanel({
  config,
  setConfig,
  validation,
  connected,
  busy,
  onRun,
  onConnect,
}: {
  config: ResearchConfig;
  setConfig: (value: ResearchConfig) => void;
  validation: Validation | null;
  connected: boolean;
  busy: boolean;
  onRun: () => void;
  onConnect: () => void;
}) {
  return (
    <>
      <div className="research-banner">
        <Info size={18} />
        <div>
          <div className="banner-title">Fixed, subject-grouped eight-fold evaluation</div>
          <p className="banner-copy">
            Each fold contains 42 training subjects and 6 held-out subjects. Hyperparameters are
            fixed before evaluation. No epoch-level random split.
          </p>
        </div>
        <span className="banner-tag">NO SUBJECT LEAKAGE</span>
      </div>
      <section className="config-section">
        <h2>Experimental protocol</h2>
        <div className="form-grid">
          <div>
            <label className="field-label" htmlFor="seed">
              Random seed
            </label>
            <Input
              id="seed"
              type="number"
              min={0}
              max={2147483647}
              value={config.seed}
              onChange={(e) => setConfig({ ...config, seed: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="calibration">
              Calibration samples per subject
            </label>
            <select
              id="calibration"
              className="select-field"
              value={config.calibration_k}
              onChange={(e) => setConfig({ ...config, calibration_k: Number(e.target.value) })}
            >
              <option value={0}>k = 0 · no calibration</option>
              <option value={5} disabled>
                k = 5 · unavailable
              </option>
              <option value={10} disabled>
                k = 10 · unavailable
              </option>
              <option value={20} disabled>
                k = 20 · unavailable
              </option>
            </select>
          </div>
        </div>
        <p className="field-note">
          Calibration and ±150 sensitivity analyses are excluded: Primary Policy 1 and offset units
          are undefined.
        </p>
      </section>
      <section className="config-section">
        <h2>Training configuration</h2>
        <div className="form-grid">
          {[
            { key: "epochs", label: "Training epochs", min: 1, max: 500, step: 1 },
            { key: "batch_size", label: "Batch size", min: 1, max: 1024, step: 1 },
            { key: "learning_rate", label: "Learning rate", min: 0.000001, max: 1, step: 0.0001 },
          ].map((field) => (
            <div key={field.key}>
              <label className="field-label" htmlFor={field.key}>
                {field.label}
              </label>
              <Input
                id={field.key}
                type="number"
                min={field.min}
                max={field.max}
                step={field.step}
                value={config[field.key as "epochs" | "batch_size" | "learning_rate"]}
                onChange={(e) => setConfig({ ...config, [field.key]: Number(e.target.value) })}
              />
            </div>
          ))}
          <div>
            <label className="field-label" htmlFor="backbone">
              Frozen feature backbone
            </label>
            <select className="select-field" id="backbone">
              <option>EEGNet-8,2 · trained per fold</option>
            </select>
          </div>
        </div>
      </section>
      <section className="config-section">
        <h2>Models to evaluate</h2>
        <div className="model-checkboxes">
          {modelCatalog.map((model) => (
            <label className="model-checkbox" key={model.name}>
              <input
                type="checkbox"
                checked={config.models.includes(model.name)}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    models: e.target.checked
                      ? [...config.models, model.name]
                      : config.models.filter((m) => m !== model.name),
                  })
                }
              />
              <span>{model.name}</span>
            </label>
          ))}
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-4">
        <Button
          onClick={connected ? onRun : onConnect}
          disabled={busy || (connected && (!validation || !config.models.length))}
        >
          {busy ? <Loader2 className="spin" /> : <Play />}
          {connected ? "Run experiment" : "Connect research service"}
        </Button>
        <span className="field-note">
          {!validation
            ? "A validated real dataset is required before training."
            : "Real CPU training can take several hours."}
        </span>
      </div>
    </>
  );
}
export function ResultsPanel({
  experiments,
  selectedId,
  setSelectedId,
  onRefresh,
  onDownload,
}: {
  experiments: Experiment[];
  selectedId: string;
  setSelectedId: (id: string) => void;
  onRefresh: () => void;
  onDownload: (id: string) => void;
}) {
  const [modelName, setModelName] = useState<string>(modelCatalog[0].name);
  const selected = experiments.find((e) => e.id === selectedId) ?? experiments[0];
  if (!selected)
    return (
      <EmptyResults description="No experiment has been executed. Evaluation metrics, fold results, confusion matrices, ROC curves, and statistical comparisons remain unavailable." />
    );
  const completed = selected.results.filter(
    (r) => r.status === "completed" && r.model === modelName && r.metrics,
  );
  const first = completed[0];
  const matrix = first?.metrics?.confusion_matrix;
  const curve = first?.metrics?.roc.fpr.map((fpr, i) => ({ fpr, tpr: first.metrics?.roc.tpr[i] }));
  return (
    <>
      <div className="form-grid mb-6">
        <div>
          <label className="field-label" htmlFor="result-experiment">
            Experiment
          </label>
          <select
            className="select-field"
            id="result-experiment"
            value={selected.id}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {experiments.map((e) => (
              <option key={e.id} value={e.id}>
                {e.id} · {e.status}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="result-model">
            Model
          </label>
          <select
            className="select-field"
            id="result-model"
            value={modelName}
            onChange={(e) => setModelName(e.target.value)}
          >
            {modelCatalog.map((m) => (
              <option key={m.name}>{m.name}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="section-head">
        <div>
          <span className={`badge ${selected.status === "completed" ? "green" : "amber"}`}>
            {selected.status} · {selected.progress}%
          </span>
          <p>{selected.message}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onRefresh}>
            <RefreshCw />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={["running", "queued"].includes(selected.status)}
            onClick={() => onDownload(selected.id)}
          >
            <Download />
            Artifacts
          </Button>
        </div>
      </div>
      {!completed.length ? (
        <EmptyResults
          title={
            selected.status === "running"
              ? "Real training in progress"
              : "No completed predictions for this model"
          }
          description="Only completed evaluations from saved held-out predictions appear here. Failed models are not assigned substitute scores."
        />
      ) : (
        <>
          <div className="section-head mt-8">
            <h2>Fold-level evaluation · {modelName}</h2>
            <span className="small-label">ACTUAL SAVED PREDICTIONS</span>
          </div>
          <div className="panel table-wrap">
            <table className="research-table">
              <thead>
                <tr>
                  <th>Fold</th>
                  <th>Accuracy</th>
                  <th>Balanced acc.</th>
                  <th>Precision</th>
                  <th>Recall</th>
                  <th>F1</th>
                  <th>ROC-AUC</th>
                </tr>
              </thead>
              <tbody>
                {completed.map((r) => (
                  <tr key={r.fold}>
                    <td className="mono">{r.fold + 1}</td>
                    {(
                      [
                        "accuracy",
                        "balanced_accuracy",
                        "precision",
                        "recall",
                        "f1",
                        "roc_auc",
                      ] as const
                    ).map((key) => (
                      <td className="mono" key={key}>
                        {r.metrics?.[key]?.toFixed(4) ?? "N/A"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="results-grid">
            <section>
              <div className="section-head">
                <h2>Confusion matrix · Fold {(first?.fold ?? 0) + 1}</h2>
              </div>
              <div className="panel">
                <div className="matrix">
                  {matrix?.flatMap((row, i) =>
                    row.map((n, j) => (
                      <div className="matrix-cell" key={`${i}-${j}`}>
                        {n}
                        <span>
                          Actual {i} · Predicted {j}
                        </span>
                      </div>
                    )),
                  )}
                </div>
              </div>
            </section>
            <section>
              <div className="section-head">
                <h2>ROC curve · Fold {(first?.fold ?? 0) + 1}</h2>
              </div>
              <div className="panel p-4">
                <ResponsiveContainer width="100%" height={235}>
                  <LineChart data={curve ?? []}>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis dataKey="fpr" type="number" domain={[0, 1]} tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 1]} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Line
                      type="stepAfter"
                      dataKey="tpr"
                      stroke="var(--primary)"
                      dot={false}
                      strokeWidth={2}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
          <section className="doc-section">
            <h2>Balanced accuracy · Across folds</h2>
            <p>
              {selected.summary?.[modelName]
                ? `${selected.summary[modelName]?.mean.toFixed(4)} ± ${selected.summary[modelName]?.std.toFixed(4)} (sample SD), ${selected.summary[modelName]?.folds}/8 folds`
                : "Aggregate metrics will be calculated when execution ends."}
            </p>
          </section>
          <div className="section-head mt-6">
            <h2>Held-out subjects & performance</h2>
          </div>
          <div className="panel table-wrap">
            <table className="research-table">
              <thead>
                <tr>
                  <th>Fold</th>
                  <th>Subject</th>
                  <th>Accuracy</th>
                  <th>Balanced accuracy</th>
                  <th>F1</th>
                </tr>
              </thead>
              <tbody>
                {completed.flatMap((r) =>
                  Object.entries(r.per_subject ?? {}).map(([subject, metrics]) => (
                    <tr key={`${r.fold}-${subject}`}>
                      <td>{r.fold + 1}</td>
                      <td className="mono">{subject}</td>
                      <td>{metrics.accuracy.toFixed(4)}</td>
                      <td>{metrics.balanced_accuracy.toFixed(4)}</td>
                      <td>{metrics.f1.toFixed(4)}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
          <section className="doc-section">
            <h2>Inspectable subject separation</h2>
            {completed.map((r) => (
              <p key={r.fold}>
                <strong>Fold {r.fold + 1}:</strong> train [{r.train_subjects?.join(", ")}] · test [
                {r.test_subjects?.join(", ")}]
              </p>
            ))}
          </section>
        </>
      )}
      <section className="doc-section">
        <h2>Statistical comparisons</h2>
        <p>
          Exploratory paired Wilcoxon across eight-fold balanced accuracy with Holm correction.
          Overlapping training sets make fold independence imperfect; significance is not evidence
          of quantum advantage.
        </p>
        {selected.statistics?.length ? (
          <div className="table-wrap">
            <table className="research-table">
              <thead>
                <tr>
                  <th>Comparison</th>
                  <th>p-value</th>
                  <th>Holm p</th>
                  <th>p &lt; 0.05</th>
                </tr>
              </thead>
              <tbody>
                {selected.statistics.map((s) => (
                  <tr key={`${s.model_a}-${s.model_b}`}>
                    <td>
                      {s.model_a} vs {s.model_b}
                    </td>
                    <td>{s.p.toFixed(6)}</td>
                    <td>{s.holm_p.toFixed(6)}</td>
                    <td>{s.significant ? "Yes" : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>Unavailable until at least two models complete all eight folds.</p>
        )}
      </section>
      {selected.results
        .filter((r) => r.status === "failed")
        .map((r) => (
          <div className="error-note" key={`${r.fold}-${r.model}`}>
            <strong>
              {r.model} · Fold {r.fold + 1} failed
            </strong>
            <pre className="whitespace-pre-wrap text-xs">{r.error}</pre>
          </div>
        ))}
    </>
  );
}
export function ArtifactsPanel({
  experiments,
  onDownload,
}: {
  experiments: Experiment[];
  onDownload: (id: string) => void;
}) {
  if (!experiments.length)
    return (
      <EmptyResults
        title="No experiment artifacts yet"
        description="Real execution saves prediction arrays, model checkpoints, fold assignments, training logs, checksum manifests, environment metadata, and statistical comparisons."
      />
    );
  return (
    <>
      {experiments.map((e) => (
        <section className="doc-section" key={e.id}>
          <div className="section-head">
            <div>
              <h2 className="mono">{e.id}</h2>
              <p>
                {e.created_at} · {e.status}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={["running", "queued"].includes(e.status)}
              onClick={() => onDownload(e.id)}
            >
              <FolderArchive />
              Download ZIP
            </Button>
          </div>
          {e.artifacts?.map((file) => (
            <div className="protocol-row" key={file}>
              <span className="flex items-center gap-2">
                <FileCode2 size={13} />
                {file}
              </span>
              <span className="small-label">PERSISTED</span>
            </div>
          ))}
          <p>
            Source revision:{" "}
            <span className="mono">{e.metadata?.git_sha ?? "Not yet recorded"}</span>
          </p>
        </section>
      ))}
    </>
  );
}
const setupCommands = `python3.13 -m venv .venv\nsource .venv/bin/activate\npip install torch==2.7.1 --index-url https://download.pytorch.org/whl/cpu\npip install -r requirements.lock\npython -m pytest backend/tests -q\npython -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000`;
const researchCommands = `python -m scripts.validate_dataset --dataset /path/to/stew\npython -m scripts.run_experiment --dataset /path/to/stew --output ~/quantummind-data/experiments\npython -m scripts.audit_experiment --experiment ~/quantummind-data/experiments/<experiment-id> --dataset /path/to/stew`;
export function ReproducibilityPanel() {
  const [copied, setCopied] = useState("");
  const copy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
    } catch {
      setCopied("failed");
    }
  };
  return (
    <>
      <div className="research-banner">
        <ShieldCheck size={18} />
        <div>
          <div className="banner-title">
            Reproducibility is a research requirement, not a result
          </div>
          <p className="banner-copy">
            Python 3.13 · exact dependency lock · CPU execution · fixed seeds · saved predictions ·
            source revision metadata.
          </p>
        </div>
      </div>
      {[
        { title: "01 · Install & start the research service", text: setupCommands, id: "setup" },
        { title: "02 · Validate, execute & audit", text: researchCommands, id: "run" },
      ].map((block) => (
        <section className="doc-section" key={block.id}>
          <div className="section-head">
            <h2>{block.title}</h2>
            <Button variant="ghost" size="sm" onClick={() => copy(block.text, block.id)}>
              {copied === block.id ? <Check /> : <Copy />}
              {copied === block.id ? "Copied" : "Copy commands"}
            </Button>
          </div>
          <pre className="code-block">{block.text}</pre>
        </section>
      ))}
      {copied === "failed" && (
        <p className="error-note">Clipboard unavailable. Select and copy the commands above.</p>
      )}
      <section className="doc-section">
        <h2>Current evidence status</h2>
        <div className="protocol-list">
          {[
            ["Source implementation", "Seven models & research pipeline"],
            ["Software tests", "Synthetic unit fixtures only; not scientific results"],
            ["Real STEW dataset", "Not supplied with this project"],
            ["Scientific execution", "Not executed"],
            ["Genuine accuracy metrics", "Not calculated"],
            ["Pretrained EEGNet checkpoint", "Not supplied; training-fold pretraining implemented"],
            ["Calibration & ±150 study", "Excluded · protocol unresolved"],
          ].map(([label, value]) => (
            <div className="protocol-row" key={label}>
              <dt>{label}</dt>
              <span>{value}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="doc-section">
        <h2>Artifact provenance</h2>
        <p>
          Each run receives a unique ID. Predictions, true labels, subject IDs, fold assignments,
          checkpoints, loss logs, file checksums, Git revision, Python and library versions, and
          hardware information are persisted by the research service. The audit recomputes metrics
          from saved arrays and can compare labels with the original dataset.
        </p>
      </section>
      <section className="doc-section">
        <h2>Numerical determinism & limitations</h2>
        <p>
          Seed 42 is the initial configuration. CPU deterministic algorithms are requested.
          Numerical results can still differ across hardware and library versions; bit-for-bit
          reproducibility is not promised. No quantum advantage is claimed. The audit checks
          consistency, not independent proof of training provenance.
        </p>
      </section>
      <section className="doc-section">
        <h2>Private research deployment</h2>
        <p>
          The Python service is separate from this dashboard. Run it locally, or deploy it behind an
          authenticated HTTPS reverse proxy with an explicit allowed dashboard address. Do not
          expose an unprotected research service or share private dataset uploads.
        </p>
      </section>
    </>
  );
}
