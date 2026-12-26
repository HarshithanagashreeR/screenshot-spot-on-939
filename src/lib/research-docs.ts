// Research documents and scripts shown in the documentation view. Each file is the
// tracked original, loaded on demand; nothing is copied or rewritten for the site.
export type DocGroup =
  | "Analysis plan"
  | "Methodology"
  | "Dataset"
  | "Models"
  | "Evaluation"
  | "Reproducibility"
  | "Scripts & configuration";

export interface ResearchDoc {
  id: string;
  title: string;
  file: string;
  group: DocGroup;
  summary: string;
  kind: "markdown" | "code";
  load: () => Promise<{ default: string }>;
}

export const docGroups: DocGroup[] = [
  "Analysis plan",
  "Methodology",
  "Dataset",
  "Models",
  "Evaluation",
  "Reproducibility",
  "Scripts & configuration",
];

const md = (
  id: string,
  title: string,
  file: string,
  group: DocGroup,
  summary: string,
  load: ResearchDoc["load"],
): ResearchDoc => ({ id, title, file, group, summary, kind: "markdown", load });
const code = (id: string, file: string, summary: string, load: ResearchDoc["load"]): ResearchDoc => ({
  id,
  title: file,
  file,
  group: "Scripts & configuration",
  summary,
  kind: "code",
  load,
});

export const researchDocs: ResearchDoc[] = [
  md("analysis-plan", "Frozen statistical analysis plan", "STATISTICAL_ANALYSIS_PLAN.md", "Analysis plan", "Subject-level tests, effect sizes, intervals and corrections fixed before any full-study result.", () => import("../../STATISTICAL_ANALYSIS_PLAN.md?raw")),
  md("methodology", "Research methodology", "docs/METHODOLOGY.md", "Methodology", "Study design, evaluation protocol and open limitations.", () => import("../../docs/METHODOLOGY.md?raw")),
  md("methodology-review", "Methodology review", "METHODOLOGY_REVIEW.md", "Methodology", "Evidence-based review of the protocol and the decisions approved from it.", () => import("../../METHODOLOGY_REVIEW.md?raw")),
  md("labeling", "Labeling protocol", "LABELING_PROTOCOL.md", "Methodology", "Why labels are experimental-condition proxies, not subjective ratings.", () => import("../../LABELING_PROTOCOL.md?raw")),
  md("segmentation", "Segmentation protocol", "SEGMENTATION_PROTOCOL.md", "Methodology", "Deterministic two-second epochs and variable epoch counts.", () => import("../../SEGMENTATION_PROTOCOL.md?raw")),
  md("dataset", "Dataset information", "docs/DATASET.md", "Dataset", "STEW format, import rules and approved preprocessing.", () => import("../../docs/DATASET.md?raw")),
  md("dataset-integrity", "Dataset integrity report", "dataset_integrity_report.md", "Dataset", "Results of validating the real 48-subject archive.", () => import("../../dataset_integrity_report.md?raw")),
  md("label-provenance", "Label provenance", "dataset_label_provenance.md", "Dataset", "Where each label comes from and how missing ratings are handled.", () => import("../../dataset_label_provenance.md?raw")),
  md("artifact-report", "Artifact rejection report", "ARTIFACT_REJECTION_REPORT.md", "Dataset", "Flatline and amplitude audit behind the approved artifact rule.", () => import("../../ARTIFACT_REJECTION_REPORT.md?raw")),
  md("preprocessing", "Preprocessing verification", "PREPROCESSING_VERIFICATION_REPORT.md", "Dataset", "Per-subject epoch counts from the real recordings.", () => import("../../PREPROCESSING_VERIFICATION_REPORT.md?raw")),
  md("implementation", "Model implementation report", "IMPLEMENTATION_REPORT.md", "Models", "What the seven models implement and what is not reproduced.", () => import("../../IMPLEMENTATION_REPORT.md?raw")),
  md("readme", "Project overview and installation", "README.md", "Models", "Architecture, installation and execution instructions.", () => import("../../README.md?raw")),
  md("pilot-predeclaration", "Pilot predeclaration", "PILOT_PREDECLARATION.md", "Evaluation", "Subjects, seed and models fixed before the pilot ran.", () => import("../../PILOT_PREDECLARATION.md?raw")),
  md("pilot-results", "Pilot results", "PILOT_RESULTS.md", "Evaluation", "Actual pilot metrics from saved held-out predictions.", () => import("../../PILOT_RESULTS.md?raw")),
  md("pilot-review", "Pilot review", "PILOT_REVIEW.md", "Evaluation", "Per-subject metrics, replay checks and measured limitations.", () => import("../../PILOT_REVIEW.md?raw")),
  md("verification", "Experiment verification report", "EXPERIMENT_VERIFICATION_REPORT.md", "Evaluation", "What was verified after the pilot, and what was not run.", () => import("../../EXPERIMENT_VERIFICATION_REPORT.md?raw")),
  md("readiness", "Experiment readiness report", "EXPERIMENT_READINESS_REPORT.md", "Evaluation", "Gates that remain before the full study.", () => import("../../EXPERIMENT_READINESS_REPORT.md?raw")),
  md("reproducibility", "Reproducibility statement", "REPRODUCIBILITY.md", "Reproducibility", "Evidence status, determinism and limitations.", () => import("../../REPRODUCIBILITY.md?raw")),
  md("reproducibility-guide", "Reproducibility guide", "REPRODUCIBILITY_GUIDE.md", "Reproducibility", "Step-by-step commands to reproduce the pipeline.", () => import("../../REPRODUCIBILITY_GUIDE.md?raw")),
  md("api", "Research service API", "docs/API.md", "Reproducibility", "Endpoints of the Python research service.", () => import("../../docs/API.md?raw")),
  md("tests", "Test report", "TEST_REPORT.md", "Reproducibility", "Automated test output; synthetic fixtures only.", () => import("../../TEST_REPORT.md?raw")),
  md("inventory", "File inventory", "FILE_INVENTORY.md", "Reproducibility", "Where each source file and report lives.", () => import("../../FILE_INVENTORY.md?raw")),
  code("config", "configs/experiment.yaml", "Tracked execution configuration.", () => import("../../configs/experiment.yaml?raw")),
  code("lock", "requirements.lock", "Exact Python dependency versions.", () => import("../../requirements.lock?raw")),
  code("script-import", "scripts/import_stew.py", "Streaming STEW archive import.", () => import("../../scripts/import_stew.py?raw")),
  code("script-validate", "scripts/validate_dataset.py", "Dataset validation command.", () => import("../../scripts/validate_dataset.py?raw")),
  code("script-pilot", "scripts/run_pilot.py", "Predeclared pilot runner.", () => import("../../scripts/run_pilot.py?raw")),
  code("script-experiment", "scripts/run_experiment.py", "Eight-fold experiment runner.", () => import("../../scripts/run_experiment.py?raw")),
  code("script-audit", "scripts/audit_experiment.py", "Recomputes metrics from saved arrays.", () => import("../../scripts/audit_experiment.py?raw")),
  code("script-records", "scripts/build_site_records.py", "Builds this site's archived record from saved artifacts.", () => import("../../scripts/build_site_records.py?raw")),
];

export const DEFAULT_DOC = "analysis-plan";
export const findDoc = (id: string | undefined) =>
  researchDocs.find((d) => d.id === id) ?? researchDocs.find((d) => d.id === DEFAULT_DOC);
