import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  Atom,
  BookOpen,
  ChevronRight,
  CircleHelp,
  Database,
  ExternalLink,
  FileBox,
  FlaskConical,
  LayoutDashboard,
  Loader2,
  Network,
  Play,
  Plus,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  apiRequest,
  modelCatalog,
  validateServiceUrl,
  type DatasetStatus,
  type Experiment,
  type ResearchConfig,
  type Validation,
} from "@/lib/research-api";
import { Overview } from "./overview";
import {
  ArtifactsPanel,
  DatasetPanel,
  ExperimentPanel,
  ModelsPanel,
  ReproducibilityPanel,
  ResultsPanel,
} from "./panels";

type View =
  "overview" | "dataset" | "models" | "experiment" | "results" | "artifacts" | "reproducibility";
const navigation = [
  { key: "overview", label: "Research overview", icon: LayoutDashboard },
  { key: "dataset", label: "Dataset validation", icon: Database },
  { key: "models", label: "Model architectures", icon: Atom },
  { key: "experiment", label: "Experiment setup", icon: SlidersHorizontal },
  { key: "results", label: "Evaluation results", icon: Activity },
  { key: "artifacts", label: "Experiment history", icon: FileBox },
] as const;
const viewCopy: Record<View, { title: string; description: string }> = {
  overview: {
    title: "Research overview",
    description: "A parameter-matched evaluation of quantum, classical, and Riemannian EEG models.",
  },
  dataset: {
    title: "Dataset validation",
    description: "Real recordings. Explicit labels. Inspectable subject separation.",
  },
  models: {
    title: "Model architectures",
    description:
      "Seven genuine implementations, with programmatically verified adapter parameter counts.",
  },
  experiment: {
    title: "Experiment setup",
    description: "Configure the subject-independent evaluation before accessing held-out data.",
  },
  results: {
    title: "Evaluation results",
    description: "Metrics computed from actual predictions on held-out subjects.",
  },
  artifacts: {
    title: "Experiment history",
    description: "Saved checkpoints, predictions, training logs, and reproducibility metadata.",
  },
  reproducibility: {
    title: "Reproducibility",
    description:
      "A transparent record of what is implemented, tested, and experimentally verified.",
  },
};
function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "The research service request failed.";
}

export function ResearchWorkspace() {
  const [view, setView] = useState<View>("overview");
  const [modal, setModal] = useState<"connect" | "upload" | null>(null);
  const [endpoint, setEndpoint] = useState<string>(import.meta.env["VITE_RESEARCH_API_URL"] ?? "");
  const [base, setBase] = useState("");
  const [validation, setValidation] = useState<Validation | null>(null);
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [afterConnect, setAfterConnect] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [config, setConfig] = useState<ResearchConfig>({
    seed: 42,
    epochs: 30,
    batch_size: 32,
    learning_rate: 0.001,
    calibration_k: 0,
    models: modelCatalog.map((m) => m.name),
  });
  const hasActive = experiments.some((e) => ["running", "queued"].includes(e.status));
  const connected = Boolean(base);
  const changeView = (next: View) => {
    setView(next);
    setError("");
    setNotice("");
  };
  const showConnect = () => {
    setError("");
    setAfterConnect(false);
    setModal("connect");
  };
  const showUpload = () => {
    setError("");
    if (connected) setModal("upload");
    else {
      setAfterConnect(true);
      setModal("connect");
    }
  };
  const refresh = async () => {
    if (!base) return;
    try {
      setExperiments(await apiRequest<Experiment[]>(base, "/experiments"));
    } catch (err) {
      setError(errorMessage(err));
    }
  };
  useEffect(() => {
    if (!base || !hasActive) return;
    const timer = window.setInterval(() => {
      void refresh();
    }, 3000);
    return () => window.clearInterval(timer);
  }, [base, hasActive]);
  useEffect(() => {
    if (!modal) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) setModal(null);
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [modal, busy]);
  const connect = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const url = validateServiceUrl(endpoint.trim());
      const health = await apiRequest<{ service: string; status: string }>(url, "/health");
      if (health.service !== "QuantumMind" || health.status !== "ok")
        throw new Error("This address is not a healthy QuantumMind research service.");
      const history = await apiRequest<Experiment[]>(url, "/experiments");
      const status = await apiRequest<DatasetStatus>(url, "/datasets/status");
      setBase(url);
      setExperiments(history);
      setValidation(status.available ? (status.report ?? null) : null);
      setModal(afterConnect ? "upload" : null);
      setNotice("Research service connected. Results are read directly from the service.");
    } catch (err) {
      setError(
        `${errorMessage(err)} Check the service address, HTTPS, and allowed dashboard origin.`,
      );
    } finally {
      setBusy(false);
    }
  };
  const upload = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const originalZip = files.length === 1 && files[0]?.name.toLowerCase().endsWith(".zip");
      if (!originalZip && (!files.some((f) => f.name === "manifest.json") || files.length < 2))
        throw new Error("Select the original STEW ZIP, or manifest.json with all numeric recordings.");
      const form = new FormData();
      let report: Validation;
      if (originalZip) {
        form.append("archive", files[0] as File);
        report = await apiRequest<Validation>(
          base,
          "/datasets/import",
          {
            method: "POST",
            body: form,
          },
          180000,
        );
      } else {
        files.forEach((file) => form.append("files", file));
        report = await apiRequest<Validation>(
          base,
          "/datasets/validate",
          {
            method: "POST",
            body: form,
          },
          180000,
        );
      }
      setValidation(report);
      setModal(null);
      setView("dataset");
      setNotice(
        `Validated ${report.subject_count} subjects and ${report.recording_count ?? report.recordings.length} real EEG recordings. No training started.`,
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const run = async () => {
    setBusy(true);
    setError("");
    try {
      if (
        !Number.isInteger(config.seed) ||
        config.seed < 0 ||
        config.seed > 2147483647 ||
        !Number.isInteger(config.epochs) ||
        !Number.isInteger(config.batch_size)
      )
        throw new Error("Seed, epochs, and batch size must be valid whole numbers.");
      const experiment = await apiRequest<Experiment>(base, "/experiments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      setExperiments((previous) => [experiment, ...previous]);
      setSelectedId(experiment.id);
      setView("results");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const download = async (id: string) => {
    try {
      const response = await fetch(`${base}/experiments/${encodeURIComponent(id)}/artifacts`);
      if (!response.ok)
        throw new Error("Artifacts are not available. Wait for the experiment to finish.");
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${id}.zip`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(errorMessage(err));
    }
  };
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="wordmark">
          <Atom className="brand-icon" strokeWidth={1.4} />
          <span>
            QuantumMind<span className="text-sidebar-muted">.</span>
          </span>
        </div>
        <div className="workspace-label">Research workspace</div>
        <p className="sidebar-section">EXPERIMENTS</p>
        <nav className="sidebar-nav" aria-label="Research workspace">
          {navigation.map((item) => (
            <Button
              variant="ghost"
              className={`nav-button ${view === item.key ? "active" : ""}`}
              key={item.key}
              onClick={() => changeView(item.key)}
              aria-current={view === item.key ? "page" : undefined}
            >
              <item.icon strokeWidth={1.5} />
              {item.label}
            </Button>
          ))}
          <Button
            variant="ghost"
            className={`nav-button ${view === "reproducibility" ? "active" : ""}`}
            onClick={() => changeView("reproducibility")}
          >
            <BookOpen strokeWidth={1.5} />
            Reproducibility
          </Button>
        </nav>
        <div className="sidebar-footer">
          <div className="side-project">
            <div className="side-project-icon">
              <FlaskConical size={16} />
            </div>
            <div className="text-xs">
              STEW EEG Study<div className="side-caption">Subject-independent evaluation</div>
            </div>
          </div>
          <div className="version">
            <span>RESEARCH BUILD v0.1</span>
            <ShieldCheck size={12} />
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={12} />
            <strong>{viewCopy[view].title}</strong>
          </div>
          <div className="top-actions">
            <span className="connection-state">
              <span className={`status-dot ${connected ? "connected" : ""}`} />
              {connected ? "SERVICE CONNECTED" : "SERVICE NOT CONNECTED"}
            </span>
            <Button
              variant="ghost"
              size="icon"
              title="Research service settings"
              aria-label="Research service settings"
              onClick={showConnect}
            >
              <Settings2 size={16} />
            </Button>
            <div className="avatar" title="QuantumMind research">
              QM
            </div>
          </div>
        </header>
        <main className="content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">QUANTUMMIND / EEG RESEARCH</p>
              <h1>{viewCopy[view].title}</h1>
              <p className="page-description">{viewCopy[view].description}</p>
            </div>
            <div className="heading-actions">
              {view === "overview" ? (
                <>
                  <Button variant="outline" size="sm" onClick={() => changeView("reproducibility")}>
                    <BookOpen />
                    Research documentation
                  </Button>
                  <Button size="sm" onClick={() => changeView("experiment")}>
                    <Plus />
                    New experiment
                  </Button>
                </>
              ) : view === "dataset" ? (
                <Button size="sm" onClick={showUpload}>
                  <Upload />
                  Upload dataset
                </Button>
              ) : view === "artifacts" ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void refresh()}
                  disabled={!connected}
                >
                  Refresh history
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={showConnect}>
                  <Network />
                  {connected ? "Service settings" : "Connect service"}
                </Button>
              )}
            </div>
          </div>
          {error && !modal && (
            <div role="alert" className="error-note">
              {error}
            </div>
          )}
          {notice && !modal && (
            <div role="status" className="field-note text-primary">
              {notice}
            </div>
          )}
          {view === "overview" && (
            <Overview
              validation={validation}
              experiments={experiments}
              onDataset={() => {
                changeView("dataset");
                showUpload();
              }}
              onModels={() => changeView("models")}
              onExperiment={() => changeView("experiment")}
              onResults={() => changeView("results")}
            />
          )}
          {view === "dataset" && (
            <DatasetPanel validation={validation} onUpload={showUpload} connected={connected} />
          )}
          {view === "models" && <ModelsPanel />}
          {view === "experiment" && (
            <ExperimentPanel
              config={config}
              setConfig={setConfig}
              validation={validation}
              connected={connected}
              busy={busy || hasActive}
              onRun={() => void run()}
              onConnect={showConnect}
            />
          )}
          {view === "results" && (
            <ResultsPanel
              experiments={experiments}
              selectedId={selectedId}
              setSelectedId={setSelectedId}
              onRefresh={() => void refresh()}
              onDownload={(id) => void download(id)}
            />
          )}
          {view === "artifacts" && (
            <ArtifactsPanel experiments={experiments} onDownload={(id) => void download(id)} />
          )}
          {view === "reproducibility" && <ReproducibilityPanel />}
          <footer className="page-footer">
            <span>QuantumMind · Parameter-matched empirical EEG evaluation</span>
            <span className="mono">
              REAL DATA ONLY <span className="mx-2">/</span> REPRODUCIBLE BY DESIGN
            </span>
          </footer>
        </main>
      </div>
      {modal && (
        <div
          className="modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget && !busy) setModal(null);
          }}
        >
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-header">
              <h2 id="modal-title">
                {modal === "connect" ? "Connect research service" : "Upload & validate dataset"}
              </h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close dialog"
                onClick={() => setModal(null)}
                disabled={busy}
              >
                <X />
              </Button>
            </div>
            {modal === "connect" ? (
              <form onSubmit={(event) => void connect(event)}>
                <label className="field-label" htmlFor="endpoint">
                  Python research service address
                </label>
                <Input
                  autoFocus
                  id="endpoint"
                  type="url"
                  placeholder="https://research.your-domain.org"
                  required
                  value={endpoint}
                  onChange={(event) => setEndpoint(event.target.value)}
                />
                <p className="field-note">
                  Run the QuantumMind Python service locally or on your research server. A published
                  dashboard requires an HTTPS service with its address allowed.
                </p>
                {error && (
                  <p className="error-note" role="alert">
                    {error}
                  </p>
                )}
                <div className="flex justify-end gap-2 mt-5">
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => {
                      setModal(null);
                      changeView("reproducibility");
                    }}
                  >
                    Setup instructions
                  </Button>
                  <Button type="submit" disabled={busy}>
                    {busy ? <Loader2 className="spin" /> : <Network />}
                    {busy ? "Connecting…" : "Connect service"}
                  </Button>
                </div>
              </form>
            ) : (
              <form onSubmit={(event) => void upload(event)}>
                <p className="field-note">
                  Select the original <span className="mono">STEW_Dataset.zip</span>, or a custom
                  <span className="mono"> manifest.json</span> with all numeric recordings. The service
                  verifies ratings, subject IDs, conditions, dimensions, and SHA-256 hashes without training.
                </p>
                <input
                  ref={fileRef}
                  className="hidden"
                  aria-label="STEW dataset files"
                  type="file"
                  accept=".zip,.json,.txt,.csv"
                  multiple
                  onChange={(event) => setFiles(Array.from(event.target.files ?? []))}
                />
                <Button
                  variant="outline"
                  className="w-full my-3 h-14"
                  type="button"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload />
                  {files.length ? `${files.length} files selected` : "Select STEW ZIP or dataset files"}
                </Button>
                <div className="max-h-32 overflow-y-auto">
                  {files.map((file) => (
                    <p className="field-note my-1 mono" key={file.name}>
                      {file.name} · {(file.size / 1024).toFixed(1)} KB
                    </p>
                  ))}
                </div>
                <p className="field-note">
                  Up to 1 GiB total. Larger datasets can use the documented command-line pipeline.
                  Only legally obtained EEG data should be uploaded.
                </p>
                {error && (
                  <p className="error-note" role="alert">
                    {error}
                  </p>
                )}
                <div className="flex justify-end mt-5">
                  <Button type="submit" disabled={busy || !files.length}>
                    {busy ? <Loader2 className="spin" /> : <ShieldCheck />}
                    {busy ? "Validating real files…" : "Validate dataset"}
                  </Button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
