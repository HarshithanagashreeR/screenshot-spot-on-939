import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Download, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Banner, PageHeading } from "@/components/research/bits";
import { useResearch } from "@/components/research/context";
import { archivedHistory, downloadText, formatUtc, historyKindLabel, toCsv, type HistoryKind } from "@/lib/research-records";
import { History as HistoryIcon } from "lucide-react";

const searchSchema = z.object({ kind: z.string().optional(), q: z.string().optional() });

export const Route = createFileRoute("/history")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Experiment history — QuantumMind" },
      { name: "description", content: "Chronological record of QuantumMind dataset validation, software tests, the real-data pilot and the full study status, each with its source." },
      { property: "og:title", content: "Experiment history — QuantumMind" },
      { property: "og:description", content: "Software tests, pilot experiments and full research experiments, kept clearly apart." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoryPage,
});

const kinds: (HistoryKind | "live")[] = ["full-study", "pilot", "software-test", "dataset", "protocol", "live"];

function HistoryPage() {
  const research = useResearch();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const setSearch = (patch: z.infer<typeof searchSchema>) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });
  const live = research.experiments.map((e) => ({
    id: e.id,
    kind: "live" as const,
    title: `Service run ${e.id}`,
    when: e.created_at,
    status: `${e.status} · ${e.progress}%`,
    detail: e.message,
    source: `research service · source ${e.metadata?.git_sha?.slice(0, 7) ?? "not recorded"}`,
    seed: e.metadata?.seed != null ? String(e.metadata.seed) : undefined,
    folds: undefined,
    models: [...new Set(e.results.map((r) => r.model))].join(", ") || undefined,
  }));
  const all = [...archivedHistory, ...live];
  const q = (search.q ?? "").trim().toLowerCase();
  const shown = all.filter(
    (e) =>
      (!search.kind || e.kind === search.kind) &&
      (!q || [e.title, e.detail, e.source, e.status, e.models ?? ""].some((t) => t.toLowerCase().includes(q))),
  );
  return (
    <>
      <PageHeading title="Experiment history" description="Every recorded run with its date, seed, models and source. Software tests, pilots and full research experiments are kept apart.">
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            downloadText(
              "quantummind_history.csv",
              toCsv(all.map((e) => ({ type: historyKindLabel[e.kind], title: e.title, when_utc: e.when ?? "", status: e.status, seed: e.seed ?? "", folds: e.folds ?? "", models: e.models ?? "", detail: e.detail, source: e.source }))),
              "text/csv",
            )
          }
        >
          <Download />
          Export history
        </Button>
        <Button variant="outline" size="sm" disabled={research.state !== "connected"} onClick={() => void research.refresh()}>
          <RefreshCw />
          Refresh live runs
        </Button>
      </PageHeading>
      <Banner icon={HistoryIcon} title="Software tests are not research results" tag="ORIGINAL RECORDS PRESERVED">
        Tests run on synthetic fixtures and only show that the code works. Only pilot and full research experiments use
        real EEG, and only a full research experiment can support a scientific claim.
      </Banner>
      <div className="toolbar">
        <label className="search-field">
          <Search size={14} />
          <span className="sr-only">Search history</span>
          <Input placeholder="Search runs, models or sources" value={search.q ?? ""} onChange={(event) => setSearch({ q: event.target.value || undefined })} />
        </label>
        <div className="chips" role="group" aria-label="Record type">
          <button type="button" className={`chip ${!search.kind ? "active" : ""}`} aria-pressed={!search.kind} onClick={() => setSearch({ kind: undefined })}>
            All ({all.length})
          </button>
          {kinds.map((k) => {
            const count = all.filter((e) => e.kind === k).length;
            return (
              <button key={k} type="button" className={`chip ${search.kind === k ? "active" : ""}`} aria-pressed={search.kind === k} onClick={() => setSearch({ kind: k })}>
                {historyKindLabel[k]} ({count})
              </button>
            );
          })}
        </div>
      </div>
      <ol className="timeline">
        {shown.map((e) => (
          <li key={`${e.kind}-${e.id}`} className={`timeline-item kind-${e.kind}`}>
            <div className="timeline-meta">
              <span className="timeline-kind">{historyKindLabel[e.kind]}</span>
              <span className="mono">{e.when ? formatUtc(e.when) : "No execution date"}</span>
            </div>
            <div className="timeline-body">
              <div className="timeline-title">
                <h2>{e.title}</h2>
                <span className={`badge ${/not executed|failed/i.test(e.status) ? "amber" : "green"}`}>{e.status}</span>
              </div>
              <p>{e.detail}</p>
              <dl className="timeline-facts">
                {e.seed && (
                  <div>
                    <dt>Seed</dt>
                    <dd className="mono">{e.seed}</dd>
                  </div>
                )}
                {e.folds && (
                  <div>
                    <dt>Folds</dt>
                    <dd>{e.folds}</dd>
                  </div>
                )}
                {e.models && (
                  <div>
                    <dt>Models</dt>
                    <dd>{e.models}</dd>
                  </div>
                )}
                <div>
                  <dt>Source</dt>
                  <dd className="mono">{e.source}</dd>
                </div>
              </dl>
              {e.kind === "live" && (
                <Button variant="outline" size="sm" className="mt-2" onClick={() => void research.download(e.id)}>
                  <Download />
                  Download artifacts
                </Button>
              )}
            </div>
          </li>
        ))}
        {!shown.length && <li className="empty-cell">No record matches these filters.</li>}
      </ol>
    </>
  );
}
