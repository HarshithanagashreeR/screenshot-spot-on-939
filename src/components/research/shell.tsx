import { useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  Atom,
  BookOpen,
  ChevronRight,
  Database,
  FileText,
  FlaskConical,
  History,
  LayoutDashboard,
  Loader2,
  Network,
  ShieldCheck,
  SlidersHorizontal,
  Unplug,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { records } from "@/lib/research-records";
import { useResearch, type ServiceState } from "./context";

export const navigation = [
  { to: "/", label: "Research overview", icon: LayoutDashboard },
  { to: "/dataset", label: "Dataset validation", icon: Database },
  { to: "/models", label: "Model architectures", icon: Atom },
  { to: "/experiment", label: "Experiment setup", icon: SlidersHorizontal },
  { to: "/results", label: "Evaluation results", icon: Activity },
  { to: "/history", label: "Experiment history", icon: History },
  { to: "/reproducibility", label: "Reproducibility", icon: ShieldCheck },
  { to: "/docs", label: "Documentation", icon: BookOpen },
] as const;

const stateCopy: Record<ServiceState, { full: string; short: string }> = {
  offline: { full: "ARCHIVED RECORD · LIVE SERVICE NOT CONNECTED", short: "ARCHIVED RECORD" },
  checking: { full: "CHECKING RESEARCH SERVICE…", short: "CHECKING…" },
  connected: { full: "LIVE SERVICE CONNECTED", short: "LIVE SERVICE" },
  unreachable: { full: "ARCHIVED RECORD · SERVICE UNREACHABLE", short: "UNREACHABLE" },
};

export function Shell({ children }: { children: React.ReactNode }) {
  const research = useResearch();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const current = navigation.find((n) => n.to === pathname) ?? navigation[0];
  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="sidebar">
        <Link to="/" className="wordmark" aria-label="QuantumMind research overview">
          <Atom className="brand-icon" strokeWidth={1.4} />
          <span>QuantumMind</span>
        </Link>
        <div className="workspace-label">Research workspace</div>
        <p className="sidebar-section">STUDY</p>
        <nav className="sidebar-nav" aria-label="Research workspace">
          {navigation.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="nav-button"
              activeProps={{ className: "active" }}
              activeOptions={{ exact: true }}
            >
              <item.icon strokeWidth={1.6} />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="side-project">
            <div className="side-project-icon">
              <FlaskConical size={16} />
            </div>
            <div className="text-xs">
              STEW EEG study<div className="side-caption">48 subjects · 8 grouped folds</div>
            </div>
          </div>
          <div className="version">
            <span>PLAN {records.plan.commit.toUpperCase()} · FROZEN</span>
            <ShieldCheck size={12} />
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={12} />
            <strong>{current.label}</strong>
          </div>
          <button
            type="button"
            className="connection-state"
            onClick={() => research.setDialog("connect")}
            aria-label={`${stateCopy[research.state].full}. Open research service settings`}
          >
            <span className={`status-dot ${research.state}`} />
            <span className="state-full">{stateCopy[research.state].full}</span>
            <span className="state-short">{stateCopy[research.state].short}</span>
            <Network size={14} />
          </button>
        </header>
        <main className="content" id="main">
          {children}
          <footer className="page-footer">
            <span>QuantumMind · Parameter-matched empirical EEG evaluation</span>
            <span className="mono">
              REAL DATA ONLY <span className="mx-2">/</span> RECORD BUILT FROM COMMIT {records.source_commit.slice(0, 7)}
            </span>
          </footer>
        </main>
      </div>
      <ConnectDialog />
      <UploadDialog />
    </div>
  );
}

function ConnectDialog() {
  const research = useResearch();
  const [address, setAddress] = useState("");
  const open = research.dialog === "connect";
  const value = address || research.savedUrl;
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return (
    <Dialog open={open} onOpenChange={(next) => !research.busy && research.setDialog(next ? "connect" : null)}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Research service</DialogTitle>
          <DialogDescription>
            Training and live dataset validation run in the separate QuantumMind Python service, not in this
            website. Without it, the site shows the archived research record.
          </DialogDescription>
        </DialogHeader>
        {research.state === "connected" ? (
          <div>
            <p className="field-note">
              Connected to <span className="mono">{research.base}</span>. Live status is re-checked every 30 seconds.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => void research.refresh()}>
                Re-check now
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  research.disconnect();
                  research.setDialog(null);
                }}
              >
                <Unplug />
                Disconnect
              </Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void research.connect(value);
            }}
          >
            <label className="field-label" htmlFor="endpoint">
              Service address
            </label>
            <Input
              autoFocus
              id="endpoint"
              type="url"
              placeholder="http://localhost:8000"
              required
              value={value}
              onChange={(event) => setAddress(event.target.value)}
            />
            <p className="field-note">Start the service so that it accepts this page, then connect:</p>
            <pre className="code-block">{`QUANTUMMIND_ORIGINS=${origin} \\\n  python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000`}</pre>
            <p className="field-note">
              A service on another machine must be served over HTTPS. The address is remembered in this browser and
              re-checked on every visit.
            </p>
            {research.problem && (
              <p className="error-note" role="alert">
                {research.problem}
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button asChild variant="outline" type="button" onClick={() => research.setDialog(null)}>
                <Link to="/docs" search={{ doc: "readme" }}>
                  <FileText />
                  Setup instructions
                </Link>
              </Button>
              <Button type="submit" disabled={research.busy}>
                {research.busy ? <Loader2 className="spin" /> : <Network />}
                {research.busy ? "Connecting…" : "Connect service"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function UploadDialog() {
  const research = useResearch();
  const [files, setFiles] = useState<File[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <Dialog
      open={research.dialog === "upload"}
      onOpenChange={(next) => !research.busy && research.setDialog(next ? "upload" : null)}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Upload and validate dataset</DialogTitle>
          <DialogDescription>
            The connected service checks subject IDs, conditions, 14 channels, 19,200 samples, ratings and SHA-256
            hashes. It never starts training.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void research.upload(files).then((ok) => {
              if (ok) {
                setFiles([]);
                research.setDialog(null);
              }
            });
          }}
        >
          <input
            ref={fileRef}
            className="hidden"
            aria-label="STEW dataset files"
            type="file"
            accept=".zip,.json,.txt,.csv"
            multiple
            onChange={(event) => setFiles(Array.from(event.target.files ?? []))}
          />
          <Button variant="outline" className="my-3 h-14 w-full" type="button" onClick={() => fileRef.current?.click()}>
            <Upload />
            {files.length ? `${files.length} file${files.length === 1 ? "" : "s"} selected` : "Select STEW_Dataset.zip or dataset files"}
          </Button>
          <div className="max-h-32 overflow-y-auto">
            {files.map((file) => (
              <p className="field-note mono my-1" key={file.name}>
                {file.name} · {(file.size / 1048576).toFixed(2)} MB
              </p>
            ))}
          </div>
          <p className="field-note">
            Use the original ZIP (about 53 MB), or manifest.json with every recording. Only upload EEG data you are
            permitted to use. Files stay on the research service and are never added to the source repository.
          </p>
          {research.problem && (
            <div className="error-note" role="alert">
              <strong>Validation failed.</strong> {research.problem}
              <div className="mt-1">
                Fix the file named above and upload again; nothing was changed on the service by a failed upload.
              </div>
            </div>
          )}
          <div className="mt-5 flex justify-end">
            <Button type="submit" disabled={research.busy || !files.length}>
              {research.busy ? <Loader2 className="spin" /> : <ShieldCheck />}
              {research.busy ? "Validating real files…" : "Validate dataset"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
