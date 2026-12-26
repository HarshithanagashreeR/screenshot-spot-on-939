import { useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { modelCatalog } from "@/lib/research-api";
import { fmt } from "@/lib/research-records";
import { EmptyState, SectionHead } from "./bits";
import { useResearch } from "./context";

/** Results read live from the connected research service. Nothing here is archived or estimated. */
export function LiveResults() {
  const research = useResearch();
  const [selectedId, setSelectedId] = useState("");
  const [modelName, setModelName] = useState<string>(modelCatalog[0].name);
  const selected = research.experiments.find((e) => e.id === selectedId) ?? research.experiments[0];
  if (research.state !== "connected")
    return (
      <EmptyState
        title="No research service connected"
        description="Live runs appear here only while the Python research service is connected. The archived pilot is under Pilot."
        action={
          <Button variant="outline" size="sm" onClick={() => research.setDialog("connect")}>
            Connect research service
          </Button>
        }
      />
    );
  if (!selected)
    return <EmptyState title="The service has no runs" description="The connected service reports an empty experiment history. Nothing has been executed on it." />;
  const completed = selected.results.filter((r) => r.status === "completed" && r.model === modelName && r.metrics);
  const summary = selected.summary?.[modelName];
  return (
    <>
      <div className="toolbar">
        <Select value={selected.id} onValueChange={setSelectedId}>
          <SelectTrigger className="w-64" aria-label="Service run">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {research.experiments.map((e) => (
              <SelectItem key={e.id} value={e.id}>
                {e.id} · {e.status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={modelName} onValueChange={setModelName}>
          <SelectTrigger className="w-56" aria-label="Model">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {modelCatalog.map((m) => (
              <SelectItem key={m.name} value={m.name}>
                {m.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" onClick={() => void research.refresh()}>
          <RefreshCw />
          Refresh
        </Button>
        <Button variant="outline" size="sm" disabled={["running", "queued"].includes(selected.status)} onClick={() => void research.download(selected.id)}>
          <Download />
          Artifacts
        </Button>
      </div>
      <p className="field-note">
        <span className={`badge ${selected.status === "completed" ? "green" : "amber"}`}>
          {selected.status} · {selected.progress}%
        </span>{" "}
        {selected.message}
      </p>
      {!completed.length ? (
        <EmptyState
          title={selected.status === "running" ? "Training in progress on the service" : "No completed predictions for this model"}
          description="Only completed evaluations from saved held-out predictions appear. A failed model is never given a substitute score."
        />
      ) : (
        <>
          <SectionHead title={`Fold-level evaluation · ${modelName}`} description={summary ? `Balanced accuracy ${fmt(summary.mean)} ± ${fmt(summary.std)} over ${summary.folds} fold${summary.folds === 1 ? "" : "s"}.` : "Aggregates appear when the run ends."} />
          <div className="panel table-wrap">
            <table className="research-table">
              <thead>
                <tr>
                  <th>Fold</th>
                  <th>Balanced accuracy</th>
                  <th>F1</th>
                  <th>ROC-AUC</th>
                  <th>Held-out subjects</th>
                </tr>
              </thead>
              <tbody>
                {completed.map((r) => (
                  <tr key={r.fold}>
                    <td className="mono">{r.fold + 1}</td>
                    <td className="mono">{fmt(r.metrics?.balanced_accuracy)}</td>
                    <td className="mono">{fmt(r.metrics?.f1)}</td>
                    <td className="mono">{fmt(r.metrics?.roc_auc)}</td>
                    <td className="mono">{r.test_subjects?.join(" · ") ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {selected.results
        .filter((r) => r.status === "failed")
        .map((r) => (
          <div className="error-note" key={`${r.fold}-${r.model}`}>
            <strong>
              {r.model} · fold {r.fold + 1} failed
            </strong>
            <pre className="whitespace-pre-wrap text-xs">{r.error}</pre>
          </div>
        ))}
    </>
  );
}
