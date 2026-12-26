import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { Check, Download, TriangleAlert } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Banner, EmptyState, KeyValues, PageHeading, SectionHead } from "@/components/research/bits";
import { LiveResults } from "@/components/research/live-results";
import { useResearch } from "@/components/research/context";
import { downloadText, fmt, formatUtc, pilot, pilotMetricRows, pilotModels, toCsv } from "@/lib/research-records";

const searchSchema = z.object({ view: z.string().optional() });

export const Route = createFileRoute("/results")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Evaluation results — QuantumMind" },
      { name: "description", content: "Evaluation results computed only from saved predictions. Verified pilot metrics are shown separately from the full study, which has not been executed." },
      { property: "og:title", content: "Evaluation results — QuantumMind" },
      { property: "og:description", content: "Verified pilot metrics and the status of the full STEW study, with no fabricated figures." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResultsPage,
});

const views = [
  { value: "full", label: "Full study" },
  { value: "pilot", label: "Pilot (verified)" },
  { value: "live", label: "Live service" },
];
const names = Object.keys(pilotModels);
const metricKeys = ["balanced_accuracy", "macro_f1", "roc_auc", "sensitivity", "specificity"] as const;
const metricLabel: Record<(typeof metricKeys)[number], string> = {
  balanced_accuracy: "Balanced accuracy",
  macro_f1: "Macro-F1",
  roc_auc: "ROC-AUC",
  sensitivity: "Sensitivity",
  specificity: "Specificity",
};
const chartData = pilot.test_subjects.map((subject) => ({
  subject: `Subject ${subject}`,
  ...Object.fromEntries(names.map((n) => [n, pilotModels[n]?.per_subject[subject]?.balanced_accuracy ?? null])),
}));
const seriesColor = ["var(--chart-1)", "var(--chart-2)"];

function ResultsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const research = useResearch();
  const view = views.some((v) => v.value === search.view) ? search.view : "full";
  return (
    <>
      <PageHeading title="Evaluation results" description="Every figure is computed from saved predictions on held-out subjects. Pilot and full-study results are never mixed.">
        <Button variant="outline" size="sm" onClick={() => downloadText("quantummind_pilot_metrics.csv", toCsv(pilotMetricRows()), "text/csv")}>
          <Download />
          Export pilot metrics
        </Button>
      </PageHeading>
      <div className="tabs" role="tablist" aria-label="Result scope">
        {views.map((v) => (
          <button
            key={v.value}
            type="button"
            role="tab"
            aria-selected={view === v.value}
            className={`tab ${view === v.value ? "active" : ""}`}
            onClick={() => void navigate({ to: ".", search: { view: v.value }, replace: true })}
          >
            {v.label}
            {v.value === "live" && research.experiments.length > 0 && <span className="tab-count">{research.experiments.length}</span>}
          </button>
        ))}
      </div>
      {view === "full" && (
        <>
          <EmptyState
            title="Full study not executed"
            description="No full-study model has been trained, so there is no accuracy, confidence interval or statistical comparison to report. This page will show them only once real predictions for all 48 subjects are saved."
            action={
              <Button asChild variant="outline" size="sm">
                <Link to="/experiment">See what is outstanding</Link>
              </Button>
            }
          />
          <SectionHead title="What will be reported" description="Fixed in the frozen analysis plan, before any result exists." />
          <div className="panel pad">
            <KeyValues
              rows={[
                { label: "Per model", value: "Subject-mean balanced accuracy, macro-F1 and ROC-AUC with SD, median and range over 48 subjects" },
                { label: "Confidence intervals", value: "95% bootstrap over subjects, 10,000 resamples" },
                { label: "Statistical comparisons", value: "Wilcoxon signed-rank on paired subject differences, Holm–Bonferroni corrected" },
                { label: "Effect sizes", value: "Mean and median paired difference, rank-biserial correlation" },
                { label: "Per subject", value: "Full table for every model and metric; no subject excluded for poor performance" },
                { label: "Failures", value: "Reported as failures; unfavourable and null results kept" },
              ]}
            />
          </div>
        </>
      )}
      {view === "pilot" && (
        <>
          <Banner icon={TriangleAlert} title="Pilot only — a feasibility check, not a study result" tone="warning" tag="NOT A FULL-STUDY RESULT">
            Run on {formatUtc(pilot.created_at)} with {pilot.training_epochs} training epoch, six training subjects
            ({pilot.train_subjects.join(", ")}) and two held-out subjects ({pilot.test_subjects.join(", ")}). Two
            subjects cannot support confidence intervals or significance tests, so none are shown. Both models scored
            below chance; that is reported as measured.
          </Banner>
          <SectionHead title="Mean over the two held-out subjects" description="Each subject counts once. Recomputed from saved predictions during the pilot review." />
          <div className="panel table-wrap">
            <table className="research-table">
              <thead>
                <tr>
                  <th>Model</th>
                  {metricKeys.map((k) => (
                    <th key={k}>{metricLabel[k]}</th>
                  ))}
                  <th>Saved predictions</th>
                </tr>
              </thead>
              <tbody>
                {names.map((n) => (
                  <tr key={n}>
                    <td>{n}</td>
                    {metricKeys.map((k) => (
                      <td className="mono" key={k}>
                        {fmt(pilotModels[n]?.subject_mean[k])}
                      </td>
                    ))}
                    <td className="mono">{pilotModels[n]?.prediction_rows}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="table-footer">Confidence intervals and statistical comparisons: not computed — n = 2 held-out subjects; the plan requires 48.</div>
          </div>
          <div className="results-grid">
            <section>
              <SectionHead title="Balanced accuracy per held-out subject" description="Dashed line: chance level 0.5." />
              <div className="panel pad">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -14 }}>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 1]} tick={{ fontSize: 11 }} />
                    <Tooltip
                      cursor={{ fill: "var(--muted)" }}
                      formatter={(value) => (typeof value === "number" ? value.toFixed(4) : String(value))}
                      contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid var(--border)" }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <ReferenceLine y={0.5} stroke="var(--muted-foreground)" strokeDasharray="5 4" />
                    {names.map((n, i) => (
                      <Bar key={n} dataKey={n} fill={seriesColor[i % seriesColor.length] ?? "var(--primary)"} radius={[2, 2, 0, 0]} isAnimationActive={false} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section>
              <SectionHead title="Confusion matrices" description="All held-out epochs pooled; rows are true classes." />
              <div className="matrix-pair">
                {names.map((n) => {
                  const [tn, fp, fnn, tp] = pilotModels[n]?.pooled.confusion_matrix_tn_fp_fn_tp ?? [];
                  return (
                    <div className="panel pad" key={n}>
                      <p className="small-label">{n.toUpperCase()}</p>
                      <table className="confusion">
                        <thead>
                          <tr>
                            <td />
                            <th>Pred. rest</th>
                            <th>Pred. task</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <th>True rest</th>
                            <td>{tn}</td>
                            <td>{fp}</td>
                          </tr>
                          <tr>
                            <th>True task</th>
                            <td>{fnn}</td>
                            <td>{tp}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
          <SectionHead title="Per-subject results" />
          <div className="panel table-wrap">
            <table className="research-table">
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Held-out subject</th>
                  <th>Epochs</th>
                  {metricKeys.map((k) => (
                    <th key={k}>{metricLabel[k]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {names.flatMap((n) =>
                  Object.entries(pilotModels[n]?.per_subject ?? {}).map(([subject, m]) => (
                    <tr key={`${n}-${subject}`}>
                      <td>{n}</td>
                      <td className="mono">{subject}</td>
                      <td className="mono">{m.epochs}</td>
                      {metricKeys.map((k) => (
                        <td className="mono" key={k}>
                          {fmt(m[k])}
                        </td>
                      ))}
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
          <SectionHead title="Verification of these figures" />
          <div className="panel pad">
            <ul className="check-list">
              {[
                `Train and held-out subjects are disjoint (${pilot.subject_overlap} shared subjects, ${pilot.epoch_overlap} shared epochs)`,
                "Channel scaling, latent scaling and the tangent reference were fitted on training subjects only",
                "Metrics recomputed exactly from the saved prediction files",
                ...names.map((n) => `${n}: checkpoint replayed on ${pilotModels[n]?.checkpoint_replay.epochs} epochs, maximum probability error ${pilotModels[n]?.checkpoint_replay.max_absolute_probability_error}`),
                `${pilot.artifact_hashes_verified} artifact hashes verified · source ${pilot.git_sha.slice(0, 7)}`,
              ].map((line) => (
                <li key={line}>
                  <Check size={13} />
                  {line}
                </li>
              ))}
            </ul>
            <p className="field-note">
              Limitations: one fixed split, one epoch, no pretrained backbone, condition-proxy labels, residual amplitude
              and line-noise artifacts. Details in the{" "}
              <Link to="/docs" search={{ doc: "pilot-review" }} className="table-link">
                pilot review
              </Link>
              .
            </p>
          </div>
        </>
      )}
      {view === "live" && <LiveResults />}
    </>
  );
}
