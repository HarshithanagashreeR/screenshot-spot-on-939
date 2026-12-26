import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Copy, Download, FileText, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Banner, KeyValues, PageHeading, SectionHead } from "@/components/research/bits";
import { dataset, downloadText, formatUtc, pilot, pilotMetricRows, records, toCsv, TRAINING_SEEDS } from "@/lib/research-records";

export const Route = createFileRoute("/reproducibility")({
  head: () => ({
    meta: [
      { title: "Reproducibility — QuantumMind" },
      { name: "description", content: "Dataset hashes, fold assignments, seeds, configuration, software environment and exports needed to reproduce the QuantumMind STEW study." },
      { property: "og:title", content: "Reproducibility — QuantumMind" },
      { property: "og:description", content: "Checksums, seeds, folds, dependencies and commands behind every QuantumMind record." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReproducibilityPage,
});

const setupCommands = `python3.13 -m venv .venv
source .venv/bin/activate
pip install torch==2.7.1 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.lock
python -m pytest backend/tests -q
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000`;
const researchCommands = `python -m scripts.import_stew --archive /path/to/STEW_Dataset.zip
python -m scripts.validate_dataset --dataset /path/to/stew
python -m scripts.run_experiment --dataset /path/to/stew --output ~/quantummind-data/experiments
python -m scripts.audit_experiment --experiment ~/quantummind-data/experiments/<experiment-id> --dataset /path/to/stew`;

const exportsList = [
  { name: "Dataset manifest", file: "stew_dataset_manifest.csv", note: "96 recordings with dimensions, ratings, flags and SHA-256", make: () => toCsv(dataset.recordings), mime: "text/csv" },
  { name: "Fold assignments", file: "quantummind_folds.json", note: "Eight subject-grouped folds, fold seed 42", make: () => JSON.stringify(records.folds, null, 2), mime: "application/json" },
  { name: "Experiment configuration", file: "quantummind_config.json", note: "Values of configs/experiment.yaml plus training seeds", make: () => JSON.stringify({ ...records.config, training_seeds: TRAINING_SEEDS, plan: records.plan }, null, 2), mime: "application/json" },
  { name: "Dependency lock", file: "requirements.lock.txt", note: `${records.lock.length} pinned Python packages`, make: () => records.lock.map((p) => `${p.name}==${p.version}`).join("\n") + "\n", mime: "text/plain" },
  { name: "Per-subject preprocessing", file: "stew_preprocessing_summary.csv", note: "Original, rejected and usable epochs for each subject", make: () => toCsv(dataset.preprocessing.subjects), mime: "text/csv" },
  { name: "Pilot metrics", file: "quantummind_pilot_metrics.csv", note: "Per-subject pilot metrics; not a full-study result", make: () => toCsv(pilotMetricRows()), mime: "text/csv" },
  { name: "Complete archived record", file: "quantummind_research_record.json", note: "Everything this site displays, in one file", make: () => JSON.stringify(records, null, 2), mime: "application/json" },
];

function ReproducibilityPage() {
  const [copied, setCopied] = useState("");
  const copy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      toast.success("Commands copied");
    } catch {
      toast.error("Clipboard unavailable", { description: "Select the commands and copy them manually." });
    }
  };
  const env = pilot.environment;
  return (
    <>
      <PageHeading title="Reproducibility" description="What is needed to repeat every recorded step, and exports of the genuine records that exist today.">
        <Button asChild variant="outline" size="sm">
          <Link to="/docs" search={{ doc: "reproducibility-guide" }}>
            <FileText />
            Reproducibility guide
          </Link>
        </Button>
      </PageHeading>
      <Banner icon={ShieldCheck} title="Reproducibility is a research requirement, not a result">
        This record was built on {formatUtc(records.generated_at)} from source commit{" "}
        <span className="mono">{records.source_commit.slice(0, 7)}</span> by scripts/build_site_records.py. Numerical
        results can differ slightly across hardware and library versions; bit-for-bit reproduction is not promised.
      </Banner>
      <section>
        <SectionHead title="Export available records" description="Only records that genuinely exist are offered. Raw EEG, checkpoints and per-epoch predictions stay in private research storage." />
        <div className="export-grid">
          {exportsList.map((e) => (
            <button
              key={e.file}
              type="button"
              className="export-card"
              onClick={() => {
                downloadText(e.file, e.make(), e.mime);
                toast.success(`${e.name} exported`, { description: e.file });
              }}
            >
              <Download size={16} />
              <span>
                <strong>{e.name}</strong>
                <small>{e.note}</small>
              </span>
            </button>
          ))}
        </div>
      </section>
      <div className="split-2 block-gap">
        <section>
          <SectionHead title="Seeds, folds and configuration" />
          <div className="panel pad">
            <KeyValues
              rows={[
                { label: "Fold partition seed", value: <span className="mono">{records.config.seed} · fixed</span> },
                { label: "Training seeds", value: <span className="mono">{TRAINING_SEEDS.join(" · ")} (+ fold index)</span> },
                { label: "Bootstrap / permutation seed", value: <span className="mono">42</span> },
                { label: "Folds", value: `${records.folds.length} subject-grouped · 42 train / 6 held out` },
                { label: "Analysis plan", value: <span className="mono">commit {records.plan.commit} · {formatUtc(records.plan.frozen_at)}</span> },
                { label: "Plan SHA-256", value: <span className="hash">{records.plan.sha256}</span> },
                { label: "Dataset fingerprint", value: <span className="hash">{dataset.fingerprint}</span> },
              ]}
            />
          </div>
        </section>
        <section>
          <SectionHead title="Software environment" description="As recorded by the real-data pilot run." />
          <div className="panel pad">
            <KeyValues
              rows={[
                { label: "Python", value: <span className="mono">{env.python}</span> },
                ...Object.entries(env.libraries).map(([name, version]) => ({ label: name, value: <span className="mono">{version}</span> })),
                { label: "Quantum backend", value: env.quantum_backend },
                { label: "Hardware", value: `${env.hardware.device.toUpperCase()} · ${env.hardware.threads} threads · ${env.hardware.platform}` },
                { label: "Source revision", value: <span className="mono">{pilot.git_sha.slice(0, 12)}</span> },
              ]}
            />
          </div>
        </section>
      </div>
      <section className="block-gap">
        <SectionHead title="Source files behind this record" description="SHA-256 of each tracked file the record was built from." />
        <div className="panel table-wrap">
          <table className="research-table">
            <thead>
              <tr>
                <th>File</th>
                <th>Bytes</th>
                <th>SHA-256</th>
              </tr>
            </thead>
            <tbody>
              {records.sources.map((s) => (
                <tr key={s.path}>
                  <td className="mono">{s.path}</td>
                  <td className="mono">{s.bytes.toLocaleString("en-US")}</td>
                  <td className="mono">{s.sha256}</td>
                </tr>
              ))}
              <tr>
                <td className="mono">QuantumMind_verified_pilot.zip</td>
                <td className="mono">private storage</td>
                <td className="mono">{pilot.bundle_sha256}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      {[
        { title: "Install and start the research service", text: setupCommands, id: "setup" },
        { title: "Import, validate, execute and audit", text: researchCommands, id: "run" },
      ].map((block) => (
        <section className="block-gap" key={block.id}>
          <SectionHead title={block.title}>
            <Button variant="ghost" size="sm" onClick={() => void copy(block.text, block.id)}>
              {copied === block.id ? <Check /> : <Copy />}
              {copied === block.id ? "Copied" : "Copy commands"}
            </Button>
          </SectionHead>
          <pre className="code-block">{block.text}</pre>
        </section>
      ))}
      <section className="block-gap">
        <SectionHead title="Evidence status" />
        <div className="panel pad">
          <KeyValues
            rows={[
              { label: "Source implementation", value: "Seven models and the research pipeline" },
              { label: "Software tests", value: "60 Python tests on synthetic fixtures; not scientific results" },
              { label: "Real STEW dataset", value: "Imported and verified; raw files kept outside the repository" },
              { label: "Real-data pilot", value: "Executed and replayed exactly; feasibility only" },
              { label: "Full study", value: "Not executed; no accuracy, interval or significance exists" },
              { label: "Pretrained EEGNet checkpoint", value: "Not supplied; the backbone is trained inside each training fold" },
              { label: "Calibration and ±150 cohort", value: "Excluded from the protocol" },
              { label: "Quantum advantage", value: "Not claimed" },
            ]}
          />
        </div>
      </section>
    </>
  );
}
