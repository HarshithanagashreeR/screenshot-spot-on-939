import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, CircleDashed, FileText, LockKeyhole, Network } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Banner, KeyValues, PageHeading, SectionHead } from "@/components/research/bits";
import { useResearch } from "@/components/research/context";
import { frozenProtocol, models, records, TRAINING_SEEDS } from "@/lib/research-records";

export const Route = createFileRoute("/experiment")({
  head: () => ({
    meta: [
      { title: "Experiment setup — QuantumMind" },
      { name: "description", content: "The frozen QuantumMind protocol: eight subject-grouped folds, seeds 42, 43 and 44, balanced accuracy as primary metric, and the workflow from training to analysis." },
      { property: "og:title", content: "Experiment setup — QuantumMind" },
      { property: "og:description", content: "Frozen experimental protocol, fold assignments and execution status of the STEW study." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExperimentPage,
});

const comparisons = [
  { family: "Primary · confirmatory", items: ["QM-AdapNet-Lite vs MLP-Adapter-44", "QM-AdapNet-Lite vs Unentangled-VQC", "QM-AdapNet-Lite vs RBF-SVM-TS"] },
  { family: "Secondary · exploratory", items: ["QM-AdapNet-Lite vs LogReg-6D", "QM-AdapNet-Lite vs Riemannian-TS-LogReg", "QM-AdapNet-Lite vs EEGNet-EndToEnd"] },
  { family: "Chance", items: ["Each of the seven models vs balanced accuracy 0.5"] },
];
const workflow = [
  "Split the 48 subjects into eight fixed folds; six are held out per fold.",
  "Fit channel scaling, the EEGNet backbone, latent scaling and the tangent reference on the 42 training subjects only.",
  "Train each stochastic model three times (seeds 42, 43, 44); fit deterministic baselines once per fold.",
  "Predict every held-out epoch with the final-epoch checkpoint and save predictions, checkpoints and logs.",
  "Compute one value per subject and metric, averaged over seeds; never pool epochs as independent.",
  "Run Wilcoxon signed-rank tests with Holm–Bonferroni correction and 10,000-resample subject bootstrap intervals.",
];

function ExperimentPage() {
  const research = useResearch();
  const connected = research.state === "connected";
  const gates = [
    { name: "Statistical analysis plan frozen", done: true, note: `commit ${records.plan.commit}` },
    { name: "Real dataset verified", done: true, note: "98 of 98 checksums" },
    { name: "Real-data pilot verified", done: true, note: "checkpoint replay exact" },
    { name: "Training-only 30-epoch adequacy check", done: false, note: "not yet predeclared or run" },
    { name: "Three-seed training and subject-level statistics in the engine", done: false, note: "engine currently runs one seed with fold-level statistics" },
    { name: "Explicit approval to start the full study", done: false, note: "not given" },
    { name: "Research service connected", done: connected, note: connected ? research.base : "needed to execute and monitor" },
  ];
  return (
    <>
      <PageHeading title="Experiment setup" description="The protocol is fixed before any held-out data is used. Configuration is shown separately from execution.">
        <Button asChild variant="outline" size="sm">
          <Link to="/docs" search={{ doc: "analysis-plan" }}>
            <FileText />
            Frozen analysis plan
          </Link>
        </Button>
      </PageHeading>
      <Banner icon={LockKeyhole} title="Configuration is frozen · execution has not started" tag="NOTHING RUNS FROM THIS PAGE">
        Opening or changing this page never starts training. The full study stays locked until every prerequisite below
        is met.
      </Banner>
      <div className="split-2">
        <section>
          <SectionHead title="Configuration" description={`Read from configs/experiment.yaml and the plan frozen at commit ${records.plan.commit}.`}>
            <span className="badge green">
              <LockKeyhole size={11} />
              Frozen
            </span>
          </SectionHead>
          <div className="panel pad">
            <KeyValues rows={frozenProtocol} />
          </div>
        </section>
        <section>
          <SectionHead title="Execution" description="What must be true before the full study can start.">
            <span className="badge amber">Not started</span>
          </SectionHead>
          <div className="panel pad">
            <ol className="stage-list">
              {gates.map((g) => (
                <li key={g.name} className={`stage ${g.done ? "done" : "pending"}`}>
                  <span className="stage-icon">{g.done ? <Check size={13} /> : <CircleDashed size={13} />}</span>
                  <span className="stage-name">{g.name}</span>
                  <span className="stage-evidence">{g.note}</span>
                </li>
              ))}
            </ol>
            <p className="field-note">
              Launch is locked: {gates.filter((g) => !g.done).length} of {gates.length} prerequisites are outstanding.
            </p>
            {!connected && (
              <Button variant="outline" size="sm" className="mt-2" onClick={() => research.setDialog("connect")}>
                <Network />
                Connect research service
              </Button>
            )}
          </div>
          <SectionHead title="Training settings" description="Fixed before execution; no early stopping or tuning on held-out subjects." />
          <div className="panel pad">
            <KeyValues
              rows={[
                { label: "Training seeds", value: <span className="mono">{TRAINING_SEEDS.join(" · ")} (+ fold index)</span> },
                { label: "Epochs", value: <span className="mono">{records.config.epochs}</span> },
                { label: "Batch size", value: <span className="mono">{records.config.batch_size}</span> },
                { label: "Learning rate", value: <span className="mono">{records.config.learning_rate}</span> },
                { label: "Backbone", value: "EEGNet-8,2 · trained per fold, then frozen" },
                { label: "Decision threshold", value: "0.5 · fixed" },
              ]}
            />
          </div>
        </section>
      </div>
      <section className="block-gap">
        <SectionHead title="Subject-grouped eight-fold cross-validation" description="Computed by the project's own splitter with fold seed 42. Every subject is held out exactly once; the other 42 train." />
        <div className="panel table-wrap">
          <table className="research-table">
            <thead>
              <tr>
                <th>Fold</th>
                <th>Held-out subjects</th>
                <th>Training subjects</th>
              </tr>
            </thead>
            <tbody>
              {records.folds.map((f) => (
                <tr key={f.fold}>
                  <td className="mono">{f.fold}</td>
                  <td className="mono">{f.test_subjects.join(" · ")}</td>
                  <td>{f.train_subjects.length} subjects</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="split-2 block-gap">
        <section>
          <SectionHead title="Approved metrics and comparisons" />
          <div className="panel pad">
            <KeyValues
              rows={[
                { label: "Primary (confirmatory)", value: "Balanced accuracy per subject, threshold 0.5" },
                { label: "Secondary", value: "Macro-F1 · ROC-AUC, with bootstrap intervals, no p-values" },
                { label: "Descriptive", value: "Sensitivity · specificity · confusion matrices" },
              ]}
            />
            {comparisons.map((c) => (
              <div key={c.family} className="mt-4">
                <p className="small-label">{c.family.toUpperCase()}</p>
                <ul className="log-list">
                  {c.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
        <section>
          <SectionHead title="Training and evaluation workflow" />
          <div className="panel pad">
            <ol className="numbered">
              {workflow.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
          <SectionHead title="Models in the study" />
          <div className="chips">
            {models.map((m) => (
              <Link key={m.name} to="/models" search={{ model: m.name }} className="chip">
                {m.name}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
