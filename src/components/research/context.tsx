import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  apiRequest,
  connectionBlocker,
  SERVICE_URL_KEY,
  validateServiceUrl,
  type DatasetStatus,
  type Experiment,
  type Validation,
} from "@/lib/research-api";

export type ServiceState = "offline" | "checking" | "connected" | "unreachable";
type DialogName = "connect" | "upload" | null;

interface ResearchContextValue {
  state: ServiceState;
  /** Address of the connected service, or "" when none is connected. */
  base: string;
  /** Last address the user entered, kept across visits. */
  savedUrl: string;
  /** Why the last connection attempt failed, in plain words. */
  problem: string;
  validation: Validation | null;
  experiments: Experiment[];
  busy: boolean;
  dialog: DialogName;
  setDialog: (dialog: DialogName) => void;
  openUpload: () => void;
  connect: (address: string, quiet?: boolean) => Promise<boolean>;
  disconnect: () => void;
  refresh: () => Promise<void>;
  upload: (files: File[]) => Promise<boolean>;
  download: (id: string) => Promise<void>;
}

const ResearchContext = createContext<ResearchContextValue | null>(null);

function message(error: unknown) {
  return error instanceof Error ? error.message : "The research service request failed.";
}

function explain(error: unknown, url: string) {
  const blocker = connectionBlocker(url, window.location.protocol);
  if (blocker) return blocker;
  const text = message(error);
  if (error instanceof TypeError || /timed? ?out|aborted|failed to fetch|networkerror/i.test(text))
    return `No answer from ${url}. Check that the service is running, and that it was started with QUANTUMMIND_ORIGINS=${window.location.origin} so it accepts requests from this page.`;
  return text;
}

export function ResearchProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ServiceState>("offline");
  const [base, setBase] = useState("");
  const [savedUrl, setSavedUrl] = useState("");
  const [problem, setProblem] = useState("");
  const [validation, setValidation] = useState<Validation | null>(null);
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<DialogName>(null);
  const uploadAfterConnect = useRef(false);

  const connect = useCallback(async (address: string, quiet = false) => {
    setBusy(true);
    setState("checking");
    setProblem("");
    let url = address.trim();
    try {
      url = validateServiceUrl(url);
      const blocker = connectionBlocker(url, window.location.protocol);
      if (blocker) throw new Error(blocker);
      const health = await apiRequest<{ service: string; status: string }>(url, "/health", undefined, 8000);
      if (health.service !== "QuantumMind" || health.status !== "ok")
        throw new Error("This address answered, but it is not a healthy QuantumMind research service.");
      const [history, status] = await Promise.all([
        apiRequest<Experiment[]>(url, "/experiments"),
        apiRequest<DatasetStatus>(url, "/datasets/status"),
      ]);
      window.localStorage.setItem(SERVICE_URL_KEY, url);
      setSavedUrl(url);
      setBase(url);
      setExperiments(history);
      setValidation(status.available ? (status.report ?? null) : null);
      setState("connected");
      if (!quiet) toast.success("Research service connected", { description: "Live status is now read directly from the service." });
      return true;
    } catch (error) {
      const reason = (() => {
        try {
          return explain(error, validateServiceUrl(url));
        } catch {
          return message(error);
        }
      })();
      setBase("");
      setProblem(reason);
      setState("unreachable");
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  // Reconnect to the last service on load; a failure leaves an honest "unreachable" state.
  useEffect(() => {
    const remembered =
      window.localStorage.getItem(SERVICE_URL_KEY) ?? (import.meta.env["VITE_RESEARCH_API_URL"] as string | undefined) ?? "";
    if (!remembered) return;
    setSavedUrl(remembered);
    void connect(remembered, true);
  }, [connect]);

  const refresh = useCallback(async () => {
    if (!base) return;
    try {
      const [history, status] = await Promise.all([
        apiRequest<Experiment[]>(base, "/experiments"),
        apiRequest<DatasetStatus>(base, "/datasets/status"),
      ]);
      setExperiments(history);
      setValidation(status.available ? (status.report ?? null) : null);
    } catch (error) {
      setBase("");
      setProblem(explain(error, base));
      setState("unreachable");
    }
  }, [base]);

  // Keep the indicator truthful: re-check a connected service, retry an unreachable one.
  const active = experiments.some((e) => ["running", "queued"].includes(e.status));
  useEffect(() => {
    if (state === "connected") {
      const timer = window.setInterval(() => void refresh(), active ? 3000 : 30000);
      return () => window.clearInterval(timer);
    }
    if (state === "unreachable" && savedUrl && !dialog) {
      const timer = window.setInterval(() => void connect(savedUrl, true), 30000);
      return () => window.clearInterval(timer);
    }
    return undefined;
  }, [state, active, savedUrl, dialog, refresh, connect]);

  const disconnect = useCallback(() => {
    window.localStorage.removeItem(SERVICE_URL_KEY);
    setBase("");
    setSavedUrl("");
    setProblem("");
    setValidation(null);
    setExperiments([]);
    setState("offline");
    toast("Research service disconnected", { description: "The archived research record is still shown." });
  }, []);

  const upload = useCallback(
    async (files: File[]) => {
      setBusy(true);
      try {
        const first = files[0];
        const zip = files.length === 1 && first?.name.toLowerCase().endsWith(".zip");
        if (!zip && (!files.some((f) => f.name === "manifest.json") || files.length < 2))
          throw new Error("Select the original STEW ZIP, or manifest.json together with every recording file.");
        const form = new FormData();
        if (zip && first) form.append("archive", first);
        else files.forEach((file) => form.append("files", file));
        const report = await apiRequest<Validation>(
          base,
          zip ? "/datasets/import" : "/datasets/validate",
          { method: "POST", body: form },
          180000,
        );
        setValidation(report);
        toast.success("Dataset validated by the service", {
          description: `${report.subject_count} subjects and ${report.recording_count ?? report.recordings.length} recordings. No training started.`,
        });
        return true;
      } catch (error) {
        setProblem(message(error));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [base],
  );

  const download = useCallback(
    async (id: string) => {
      try {
        const response = await fetch(`${base}/experiments/${encodeURIComponent(id)}/artifacts`);
        if (!response.ok) throw new Error("Artifacts are not available yet. Wait for the run to finish.");
        const url = URL.createObjectURL(await response.blob());
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `${id}.zip`;
        anchor.click();
        URL.revokeObjectURL(url);
      } catch (error) {
        toast.error("Download failed", { description: message(error) });
      }
    },
    [base],
  );

  const openUpload = useCallback(() => {
    setProblem("");
    if (state === "connected") setDialog("upload");
    else {
      uploadAfterConnect.current = true;
      setDialog("connect");
    }
  }, [state]);

  const connectAndContinue = useCallback(
    async (address: string, quiet?: boolean) => {
      const ok = await connect(address, quiet);
      if (ok && dialog === "connect") {
        setDialog(uploadAfterConnect.current ? "upload" : null);
        uploadAfterConnect.current = false;
      }
      return ok;
    },
    [connect, dialog],
  );

  const changeDialog = useCallback((next: DialogName) => {
    if (!next) uploadAfterConnect.current = false;
    setProblem((current) => (next ? "" : current));
    setDialog(next);
  }, []);

  const value = useMemo<ResearchContextValue>(
    () => ({
      state,
      base,
      savedUrl,
      problem,
      validation,
      experiments,
      busy,
      dialog,
      setDialog: changeDialog,
      openUpload,
      connect: connectAndContinue,
      disconnect,
      refresh,
      upload,
      download,
    }),
    [state, base, savedUrl, problem, validation, experiments, busy, dialog, changeDialog, openUpload, connectAndContinue, disconnect, refresh, upload, download],
  );
  return <ResearchContext.Provider value={value}>{children}</ResearchContext.Provider>;
}

export function useResearch() {
  const value = useContext(ResearchContext);
  if (!value) throw new Error("useResearch must be used inside ResearchProvider");
  return value;
}
