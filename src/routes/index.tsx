import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Atom,
  BookOpen,
  Check,
  CircleDashed,
  Database,
  FlaskConical,
  LockKeyhole,
  Play,
  ShieldCheck,
  TriangleAlert,
  Users,
  Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Banner, PageHeading, SectionHead, StatCard } from "@/components/research/bits";
import { CircuitDiagram, ModelTable } from "@/components/research/overview";
import { useResearch } from "@/components/research/context";
import { dataset, fmt, frozenProtocol, pilot, pilotModels, records, researchStages } from "@/lib/research-records";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QuantumMind — EEG Research Workspace" },
      {
        name: "description",
        content:
          "Subject-independent EEG workload classification on STEW with parameter-matched quantum, classical and Riemannian models. Verified dataset, frozen analysis plan, transparent status.",
      },
      { property: "og:title", content: "QuantumMind — EEG Research Workspace" },
      {
        property: "og:description",
        content: "A reproducible quantum-classical EEG study: verified data, seven implemented models and a frozen analysis plan.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OverviewPage,
});

function OverviewPage() {
  const research = useResearch();
  const done = researchStages.filter((s) => s.state === "done").length;
  const liveCompleted = research.experiments.filter((e) => e.status === "completed").length;
  return (
    <>
      <PageHeading
        title="Research overview"
        description="A parameter-matched evaluation of quantum, classical and Riemannian EEG models on the STEW dataset."
      >
        <Button asChild variant="outline" size="sm">
          <Link to="/docs">
            <BookOpen />
            Research documentation
          </Link>
        </Button>
        <Button asChild size="sm">
          <Link to="/experiment">
            Experiment setup
            <ArrowRight />
          </Link>
        </Button>
      </PageHeading>
      <Banner icon={ShieldCheck} title="Dataset verified · pilot verified · full study not executed" tag="NO FULL-STUDY RESULTS">
        The real 48-subject STEW archive passed every integrity check and a predeclared two-model pilot was replayed
        exactly. No full-study training, accuracy or significance exists yet, and none is shown.
      </Banner>
      {research.state === "unreachable" && (
        <Banner icon={TriangleAlert} title="The saved research service is not answering" tone="warning">
          {research.problem} The archived record below is unaffected.
        </Banner>
      )}
      <div className="stats-row">
        <StatCard label="Verified subjects" value={String(dataset.subject_count)} suffix="/ 48" note={`${dataset.recording_count} recordings · ${dataset.hashes_total} checksums`} icon={Users} />
        <StatCard label="Model architectures" value="7" suffix="implemented" note="2 quantum · 2 neural · 3 classical" icon={Atom} />
        <StatCard label="Matched parameters" value="44" suffix="trainable" note="Three adapters, counted from code" icon={Workflow} />
        <StatCard
          label="Full-study runs"
          value="0"
          suffix="of 1 planned"
          note={`1 verified pilot · ${liveCompleted} live service run${liveCompleted === 1 ? "" : "s"}`}
          icon={FlaskConical}
          verified={false}
        />
      </div>
      <div className="workspace-grid">
        <div>
          <section>
            <SectionHead title="Model comparison" description="Seven implemented models, compared without a presumed quantum advantage.">
              <Button asChild variant="ghost" size="sm">
                <Link to="/models">
                  Architectures
                  <ArrowRight />
                </Link>
              </Button>
            </SectionHead>
            <ModelTable />
          </section>
          <section className="block-gap">
            <SectionHead title="Research progress" description={`${done} of ${researchStages.length} stages complete. Each completed stage names its saved evidence.`}>
              <span className="small-label">
                {done}/{researchStages.length} STAGES
              </span>
            </SectionHead>
            <div className="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={researchStages.length} aria-valuenow={done} aria-label="Research stages complete">
              <span style={{ width: `${(done / researchStages.length) * 100}%` }} />
            </div>
            <ol className="stage-list">
              {researchStages.map((stage) => (
                <li key={stage.name} className={`stage ${stage.state}`}>
                  <span className="stage-icon">{stage.state === "done" ? <Check size={13} /> : <CircleDashed size={13} />}</span>
                  <span className="stage-name">{stage.name}</span>
                  <span className="stage-evidence">{stage.evidence}</span>
                </li>
              ))}
            </ol>
          </section>
          <section className="block-gap">
            <SectionHead title="Experiment pipeline">
              <span className="small-label">SUBJECT-INDEPENDENT</span>
            </SectionHead>
            <div className="pipeline-steps">
              {[
                { name: "Validate dataset", text: "STEW files · labels · checksums", icon: Database, done: true },
                { name: "Prepare EEG", text: "1–45 Hz · 2 s epochs · flatline rejection", icon: Workflow, done: true },
                { name: "Train & evaluate", text: "8 folds · 3 seeds · held-out subjects", icon: Play, done: false },
                { name: "Analyse", text: "48 subjects · Wilcoxon · bootstrap", icon: ShieldCheck, done: false },
              ].map((step, i) => (
                <div className="pipeline-step" key={step.name}>
                  <div className="step-number">
                    0{i + 1}
                    <step.icon size={15} />
                  </div>
                  <h3>{step.name}</h3>
                  <p>{step.text}</p>
                  <span className={`badge ${step.done ? "green" : ""}`}>{step.done ? "Verified on real data" : "Not executed"}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="block-gap">
            <SectionHead title="Latest verified evidence: pilot" description={`Feasibility run of ${pilot.created_at.slice(0, 10)}. One training epoch, two held-out subjects — not a study result.`}>
              <Button asChild variant="ghost" size="sm">
                <Link to="/results">
                  Evaluation results
                  <ArrowRight />
                </Link>
              </Button>
            </SectionHead>
            <div className="panel table-wrap">
              <table className="research-table">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>Balanced accuracy</th>
                    <th>Macro-F1</th>
                    <th>ROC-AUC</th>
                    <th>Scope</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(pilotModels).map(([name, m]) => (
                    <tr key={name}>
                      <td>{name}</td>
                      <td className="mono">{fmt(m.subject_mean["balanced_accuracy"])}</td>
                      <td className="mono">{fmt(m.subject_mean["macro_f1"])}</td>
                      <td className="mono">{fmt(m.subject_mean["roc_auc"])}</td>
                      <td>
                        <span className="badge amber">Pilot · mean of 2 subjects</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
        <aside className="research-aside">
          <section className="protocol-section">
            <SectionHead title="Frozen research protocol">
              <LockKeyhole size={15} className="text-muted-foreground" />
            </SectionHead>
            <dl className="protocol-list">
              {frozenProtocol.slice(0, 13).map((row) => (
                <div className="protocol-row" key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
            <p className="protocol-footnote">
              Frozen at commit {records.plan.commit}. All learned transformations are fitted on training subjects only.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-4 w-full">
              <Link to="/experiment">
                Full protocol
                <ArrowRight />
              </Link>
            </Button>
          </section>
          <section className="circuit-section">
            <p className="eyebrow">QUANTUM ARCHITECTURE</p>
            <h3 className="circuit-title">QM-AdapNet-Lite</h3>
            <CircuitDiagram />
            <p className="circuit-caption">
              {pilot.quantum_circuit.wires} qubits · {pilot.quantum_circuit.num_gates} gates · depth {pilot.quantum_circuit.depth}
              <br />
              Pauli-Z expectation readout
              <br />
              <span className="text-primary">PennyLane statevector simulation, no shots</span>
            </p>
          </section>
        </aside>
      </div>
      <div className="integrity-note">
        <ShieldCheck size={17} />
        <span>
          <strong className="font-medium text-foreground">Scientific integrity by design.</strong> No synthetic
          research results. Every number on this site is read from saved artifacts or computed from the research code.
        </span>
      </div>
    </>
  );
}
