# QuantumMind file inventory

Baseline commit: `c03a59afcf8ccf08b0d4b24f476b73a50ec54710`. Raw EEG and the uploaded ZIP are external evidence, not repository files.

## Methodology-relevant files directly inspected

- `configs/experiment.yaml`
- `backend/app/main.py`
- `backend/data/stew.py`
- `backend/training/engine.py`
- `backend/training/protocol.py`
- `backend/training/checkpoints.py`
- `backend/preprocessing/riemann.py`
- `backend/evaluation/audit.py`
- `backend/evaluation/metrics.py`
- `backend/models/qm_adapnet_lite.py`
- `backend/models/unentangled_vqc.py`
- `backend/models/mlp_adapter.py`
- `backend/models/eegnet.py`
- `backend/models/classical_baselines.py`
- `backend/tests/conftest.py`
- `backend/tests/test_research.py`
- `backend/tests/test_api.py`
- `backend/tests/test_pipeline.py`
- `src/components/research/workspace.tsx`
- `src/components/research/panels.tsx`
- `src/lib/research-api.ts`
- `src/test/research-api.test.ts`
- `src/test/app-routing.test.tsx`
- `docs/DATASET.md`
- `docs/METHODOLOGY.md`
- `docs/API.md`
- `README.md`
- `REPRODUCIBILITY.md`
- `IMPLEMENTATION_REPORT.md`
- `scripts/run_experiment.py`
- `scripts/validate_dataset.py`

## Seven actual model implementation files

- QM-AdapNet-Lite: `backend/models/qm_adapnet_lite.py`
- Unentangled-VQC: `backend/models/unentangled_vqc.py`
- MLP-Adapter-44: `backend/models/mlp_adapter.py`
- RBF-SVM-TS: `backend/models/classical_baselines.py`
- Riemannian-TS-LogReg: `backend/models/classical_baselines.py`
- LogReg-6D: `backend/models/classical_baselines.py`
- EEGNet-EndToEnd: `backend/models/eegnet.py`

## Complete baseline source inventory

```text
.dockerignore
.gitignore
.lovable/project.json
.prettierignore
.prettierrc
AGENTS.md
Dockerfile
IMPLEMENTATION_REPORT.md
README.md
REPRODUCIBILITY.md
backend/app/main.py
backend/data/stew.py
backend/evaluation/audit.py
backend/evaluation/metrics.py
backend/models/classical_baselines.py
backend/models/eegnet.py
backend/models/mlp_adapter.py
backend/models/qm_adapnet_lite.py
backend/models/unentangled_vqc.py
backend/preprocessing/riemann.py
backend/tests/conftest.py
backend/tests/test_api.py
backend/tests/test_pipeline.py
backend/tests/test_research.py
backend/training/checkpoints.py
backend/training/engine.py
backend/training/protocol.py
bun.lock
bunfig.toml
components.json
compose.yaml
configs/experiment.yaml
docs/API.md
docs/DATASET.md
docs/METHODOLOGY.md
eslint.config.js
package.json
public/favicon.ico
public/robots.txt
requirements.lock
requirements.txt
roadmap.md
scripts/audit_experiment.py
scripts/run_experiment.py
scripts/validate_dataset.py
src/components/research/overview.tsx
src/components/research/panels.tsx
src/components/research/workspace.tsx
src/components/ui/accordion.tsx
src/components/ui/alert-dialog.tsx
src/components/ui/alert.tsx
src/components/ui/aspect-ratio.tsx
src/components/ui/avatar.tsx
src/components/ui/badge.tsx
src/components/ui/breadcrumb.tsx
src/components/ui/button.tsx
src/components/ui/calendar.tsx
src/components/ui/card.tsx
src/components/ui/carousel.tsx
src/components/ui/chart.tsx
src/components/ui/checkbox.tsx
src/components/ui/collapsible.tsx
src/components/ui/command.tsx
src/components/ui/context-menu.tsx
src/components/ui/dialog.tsx
src/components/ui/drawer.tsx
src/components/ui/dropdown-menu.tsx
src/components/ui/form.tsx
src/components/ui/hover-card.tsx
src/components/ui/input-otp.tsx
src/components/ui/input.tsx
src/components/ui/label.tsx
src/components/ui/menubar.tsx
src/components/ui/navigation-menu.tsx
src/components/ui/pagination.tsx
src/components/ui/popover.tsx
src/components/ui/progress.tsx
src/components/ui/radio-group.tsx
src/components/ui/resizable.tsx
src/components/ui/scroll-area.tsx
src/components/ui/select.tsx
src/components/ui/separator.tsx
src/components/ui/sheet.tsx
src/components/ui/sidebar.tsx
src/components/ui/skeleton.tsx
src/components/ui/slider.tsx
src/components/ui/sonner.tsx
src/components/ui/switch.tsx
src/components/ui/table.tsx
src/components/ui/tabs.tsx
src/components/ui/textarea.tsx
src/components/ui/toggle-group.tsx
src/components/ui/toggle.tsx
src/components/ui/tooltip.tsx
src/hooks/use-mobile.tsx
src/lib/error-capture.ts
src/lib/error-page.ts
src/lib/lovable-error-reporting.ts
src/lib/research-api.ts
src/lib/utils.ts
src/routeTree.gen.ts
src/router.tsx
src/routes/README.md
src/routes/__root.tsx
src/routes/index.tsx
src/server.ts
src/start.ts
src/styles.css
src/test/app-routing.test.tsx
src/test/research-api.test.ts
src/test/setup.ts
tsconfig.json
vite.config.ts
vitest.config.ts
```

## Files added in this review

- `ARTIFACT_REJECTION_REPORT.md`
- `EXPERIMENT_READINESS_REPORT.md`
- `FILE_INVENTORY.md`
- `LABELING_PROTOCOL.md`
- `METHODOLOGY_REVIEW.md`
- `PROJECT_PRESERVATION_REPORT.md`
- `REPRODUCIBILITY_GUIDE.md`
- `SEGMENTATION_PROTOCOL.md`
- `TEST_REPORT.md`
- `artifact_epoch_counts.csv`
- `backend/data/stew_import.py`
- `backend/tests/test_stew_import.py`
- `dataset_hashes.csv`
- `dataset_integrity_report.md`
- `dataset_label_provenance.md`
- `dataset_manifest.csv`
- `scripts/import_stew.py`

## Existing files updated

- `IMPLEMENTATION_REPORT.md`
- `README.md`
- `REPRODUCIBILITY.md`
- `backend/app/main.py`
- `docs/API.md`
- `docs/DATASET.md`
- `roadmap.md`
- `src/components/research/panels.tsx`
- `src/components/research/workspace.tsx`
- `src/lib/research-api.ts`

## External raw evidence (not committed)

- `/mnt/user-uploads/project/STEW_Dataset.zip`: 54,811,358 bytes; SHA-256 `539aeb2c307b267548278638b2fcba16b205ce107775b7dd5b88f639367bee1d`.
- `/mnt/user-uploads/project/stew_dataset_audit.py`: supplied audit script, read and executed unchanged with a runtime NumPy compatibility alias.
- `/tmp/quantummind-runtime`: temporary private imported recordings and generated active-dataset status.
