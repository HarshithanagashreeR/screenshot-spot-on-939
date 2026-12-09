import {
  ArrowRight,
  ArrowUpRight,
  Atom,
  Check,
  CircleDashed,
  Database,
  FlaskConical,
  Info,
  LockKeyhole,
  Play,
  ShieldCheck,
  Users,
  Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { modelCatalog, type Experiment, type Validation } from "@/lib/research-api";

export function EmptyResults({
  title = "Experiment not executed",
  description = "Upload and validate the STEW dataset to begin. Results will appear only after real training and evaluation.",
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-results">
      <FlaskConical size={27} strokeWidth={1.4} />
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function ModelTable({ detailed = false }: { detailed?: boolean }) {
  return (
    <div className="panel">
      <div className="table-wrap">
        <table className="research-table">
          <thead>
            <tr>
              <th>Model architecture</th>
              <th>Trainable params</th>
              <th>{detailed ? "Simulator / library" : "Qubits"}</th>
              <th>Implementation</th>
            </tr>
          </thead>
          <tbody>
            {modelCatalog.map((model, i) => (
              <tr key={model.name} className={i === 0 ? "featured" : ""}>
                <td>
                  <div className="model-title">
                    <span className={`model-mark ${model.group}`} />
                    {model.name}
                    {i === 0 && <Atom size={12} className="text-primary" />}
                  </div>
                  <div className="model-type">{detailed ? model.detail : model.type}</div>
                </td>
                <td>
                  <span className="mono">{model.parameters}</span>
                  {i === 0 && <div className="model-type">31 shared + 13 adaptive</div>}
                </td>
                <td className="mono">{detailed ? model.implementation : model.qubits}</td>
                <td>
                  <span className="badge green">
                    <Check size={10} />
                    Source ready
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-footer">
        <Info size={12} />
        Parameter counts describe implemented architectures, not experimental performance.
      </div>
    </div>
  );
}
export function CircuitDiagram() {
  return (
    <svg
      className="circuit"
      viewBox="0 0 280 162"
      role="img"
      aria-label="Six-qubit circuit schematic: input encoding, variational rotations, cyclic entanglement, and Pauli-Z readout"
    >
      <title>QM-AdapNet-Lite circuit schematic</title>
      {Array.from({ length: 6 }, (_, i) => {
        const y = 20 + i * 23;
        return (
          <g key={i}>
            <text x="0" y={y + 3} fill="currentColor" fontSize="9" fontFamily="monospace">
              q{i}
            </text>
            <path d={`M22 ${y} H274`} stroke="currentColor" strokeWidth=".7" opacity=".5" />
            <rect
              x="32"
              y={y - 8}
              width="27"
              height="16"
              rx="2"
              fill="var(--accent)"
              stroke="currentColor"
              strokeWidth=".7"
            />
            <text x="45.5" y={y + 3} textAnchor="middle" fill="currentColor" fontSize="8">
              Rᵧ
            </text>
            <rect
              x="76"
              y={y - 8}
              width="48"
              height="16"
              rx="2"
              fill="var(--accent)"
              stroke="currentColor"
              strokeWidth=".7"
            />
            <text x="100" y={y + 3} textAnchor="middle" fill="currentColor" fontSize="8">
              Rᵧ R𝓏
            </text>
            <rect
              x="155"
              y={y - 8}
              width="52"
              height="16"
              rx="2"
              fill="var(--card)"
              stroke="currentColor"
              strokeWidth=".7"
              strokeDasharray="2 2"
            />
            <text x="181" y={y + 3} textAnchor="middle" fill="currentColor" fontSize="7">
              CNOT
            </text>
            <rect
              x="242"
              y={y - 8}
              width="24"
              height="16"
              rx="2"
              fill="var(--accent)"
              stroke="currentColor"
              strokeWidth=".7"
            />
            <text x="254" y={y + 3} textAnchor="middle" fill="currentColor" fontSize="8">
              ⟨Z⟩
            </text>
          </g>
        );
      })}
      <path d="M212 20 H222 V135 H212" stroke="currentColor" strokeWidth=".8" fill="none" />
      <text x="43" y="157" textAnchor="middle" fill="var(--muted-foreground)" fontSize="7">
        Encode
      </text>
      <text x="150" y="157" textAnchor="middle" fill="var(--muted-foreground)" fontSize="7">
        2 layers · cyclic ring
      </text>
      <text x="254" y="157" textAnchor="middle" fill="var(--muted-foreground)" fontSize="7">
        Readout
      </text>
    </svg>
  );
}
export function Overview({
  validation,
  experiments,
  onDataset,
  onModels,
  onExperiment,
  onResults,
}: {
  validation: Validation | null;
  experiments: Experiment[];
  onDataset: () => void;
  onModels: () => void;
  onExperiment: () => void;
  onResults: () => void;
}) {
  const complete = experiments.filter((e) => e.status === "completed").length;
  const stats = [
    {
      label: "Dataset subjects",
      value: validation ? String(validation.subject_count) : "—",
      suffix: "/ 48",
      note: validation ? "Validated from dataset files" : "Awaiting dataset validation",
      icon: Users,
    },
    {
      label: "Model architectures",
      value: "7",
      suffix: "models",
      note: "2 quantum · 5 classical",
      icon: Atom,
    },
    {
      label: "Matched parameters",
      value: "44",
      suffix: "trainable",
      note: "Hybrid & classical adapters",
      icon: Workflow,
    },
    {
      label: "Completed experiments",
      value: String(complete).padStart(2, "0"),
      suffix: "runs",
      note: complete ? "Read from research service" : "No results generated",
      icon: FlaskConical,
    },
  ];
  return (
    <>
      {!validation && (
        <div className="research-banner">
          <Info size={18} />
          <div>
            <div className="banner-title">
              The experiment is ready to configure. The data is not yet available.
            </div>
            <p className="banner-copy">
              No STEW dataset has been validated. Training, predictions, and evaluation metrics have
              not been generated.
            </p>
          </div>
          <span className="banner-tag">AWAITING DATA</span>
        </div>
      )}
      {validation && (
        <div className="research-banner">
          <ShieldCheck size={18} />
          <div>
            <div className="banner-title">
              Dataset validated · {validation.epochs.toLocaleString()} EEG epochs
            </div>
            <p className="banner-copy">
              File integrity checks passed. Independent verification of manifest labels remains
              required before publication.
            </p>
          </div>
          <span className="banner-tag">DATA AVAILABLE</span>
        </div>
      )}
      <div className="stats-row">
        {stats.map((stat) => (
          <div className="stat-card" key={stat.label}>
            <div className="stat-label">
              {stat.label}
              <stat.icon strokeWidth={1.5} />
            </div>
            <div className="stat-value">
              {stat.value}
              <span>{stat.suffix}</span>
            </div>
            <div className="stat-note">
              <CircleDashed />
              {stat.note}
            </div>
          </div>
        ))}
      </div>
      <div className="workspace-grid">
        <div>
          <section>
            <div className="section-head">
              <div>
                <h2>Model comparison</h2>
                <p>Parameter-matched evaluation, without a presumed quantum advantage.</p>
              </div>
              <Button variant="ghost" size="sm" onClick={onModels}>
                View architectures
                <ArrowUpRight />
              </Button>
            </div>
            <ModelTable />
          </section>
          <section className="pipeline">
            <div className="section-head">
              <h2>Experiment pipeline</h2>
              <span className="small-label">SUBJECT-INDEPENDENT</span>
            </div>
            <div className="pipeline-steps">
              {[
                {
                  name: "Validate dataset",
                  text: "STEW files · labels · checksums",
                  icon: Database,
                },
                { name: "Prepare EEG", text: "14 channels · 2-second epochs", icon: Workflow },
                { name: "Train & evaluate", text: "8 folds · held-out subjects", icon: Play },
                {
                  name: "Save artifacts",
                  text: "Predictions · checkpoints · logs",
                  icon: ShieldCheck,
                },
              ].map((step, i) => (
                <div className="pipeline-step" key={step.name}>
                  <div className="step-number">
                    0{i + 1}
                    <step.icon size={14} />
                  </div>
                  <h3>{step.name}</h3>
                  <p>{step.text}</p>
                </div>
              ))}
            </div>
          </section>
          <section className="latest-section">
            <div className="section-head">
              <h2>Latest evaluation</h2>
              <Button variant="ghost" size="sm" onClick={onResults}>
                All results
                <ArrowRight />
              </Button>
            </div>
            {experiments.length ? (
              <div className="panel">
                <table className="research-table">
                  <thead>
                    <tr>
                      <th>Experiment</th>
                      <th>Status</th>
                      <th>Progress</th>
                    </tr>
                  </thead>
                  <tbody>
                    {experiments.slice(0, 3).map((e) => (
                      <tr key={e.id}>
                        <td className="mono">{e.id}</td>
                        <td>
                          <span className={`badge ${e.status === "completed" ? "green" : "amber"}`}>
                            {e.status}
                          </span>
                        </td>
                        <td>{e.progress}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyResults
                action={
                  <Button variant="outline" size="sm" onClick={onDataset}>
                    <Database />
                    Validate dataset
                    <ArrowRight />
                  </Button>
                }
              />
            )}
          </section>
        </div>
        <aside className="research-aside">
          <section className="protocol-section">
            <div className="section-head">
              <h2>Research protocol</h2>
              <LockKeyhole size={14} className="text-muted-foreground" />
            </div>
            <dl className="protocol-list">
              {[
                ["Dataset", "STEW"],
                ["Expected subjects", "48"],
                ["EEG channels", "14"],
                ["Sampling frequency", "128 Hz"],
                ["Epoch shape", "256 × 14"],
                ["Cross-validation", "8-fold grouped"],
                ["Train / test subjects", "42 / 6"],
                ["Random seed", "42"],
                ["Calibration", "k = 0 only"],
              ].map(([label, value]) => (
                <div className="protocol-row" key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="protocol-footnote">
              Protocol targets, not observed dataset statistics. All transformations are fitted on
              training subjects only.
            </p>
            <Button variant="outline" size="sm" className="mt-4 w-full" onClick={onExperiment}>
              Experiment configuration
              <ArrowRight />
            </Button>
          </section>
          <section className="circuit-section">
            <p className="eyebrow">QUANTUM ARCHITECTURE</p>
            <h3 className="circuit-title">QM-AdapNet-Lite</h3>
            <CircuitDiagram />
            <p className="circuit-caption">
              6 qubits · 2 variational layers
              <br />
              Pauli-Z expectation readout
              <br />
              <span className="text-primary">PennyLane statevector simulation</span>
            </p>
          </section>
        </aside>
      </div>
      <div className="integrity-note">
        <ShieldCheck size={17} />
        <span>
          <strong className="font-medium text-foreground">Scientific integrity by design.</strong>{" "}
          No synthetic research results. Every metric must trace back to saved predictions and
          held-out subject labels.
        </span>
      </div>
    </>
  );
}
