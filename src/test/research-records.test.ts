import { describe, expect, it } from "vitest";
import { connectionBlocker, modelCatalog } from "@/lib/research-api";
import { researchDocs } from "@/lib/research-docs";
import { archivedHistory, dataset, frozenProtocol, modelCounts, models, pilot, pilotModels, records, toCsv, TRAINING_SEEDS } from "@/lib/research-records";

describe("archived research record", () => {
  it("holds the verified STEW structure: 48 subjects, 96 recordings, 14 channels, 128 Hz", () => {
    expect(dataset.subject_count).toBe(48);
    expect(dataset.recordings).toHaveLength(96);
    expect(dataset.recordings.every((r) => r.channels === 14 && r.samples === 19200 && r.sampling_hz === 128)).toBe(true);
    expect(dataset.missing_rating_subjects).toEqual(["05", "24", "42"]);
  });
  it("holds eight subject-grouped folds that hold out every subject exactly once", () => {
    expect(records.folds).toHaveLength(8);
    const held = records.folds.flatMap((f) => f.test_subjects).sort();
    expect(held).toHaveLength(48);
    expect(new Set(held).size).toBe(48);
    for (const f of records.folds) {
      expect(f.test_subjects).toHaveLength(6);
      expect(f.train_subjects.some((s) => f.test_subjects.includes(s))).toBe(false);
    }
  });
  it("shows the frozen protocol: seeds 42, 43, 44, balanced accuracy primary, no ±150 cohort", () => {
    expect([...TRAINING_SEEDS]).toEqual([42, 43, 44]);
    const value = (label: string) => frozenProtocol.find((r) => r.label === label)?.value;
    expect(value("Primary metric")).toBe("Balanced accuracy");
    expect(value("Secondary metrics")).toBe("Macro-F1 · ROC-AUC");
    expect(value("Cohort")).toBe("48 subjects only · no ±150 cohort");
    expect(value("Band-pass filter")).toBe("1–45 Hz · no notch");
    expect(records.plan.commit).toBe("826fc79");
  });
  it("displays parameter counts that match the counts computed from the model code", () => {
    for (const name of ["QM-AdapNet-Lite", "Unentangled-VQC", "MLP-Adapter-44"]) expect(modelCounts[name]?.total).toBe(44);
    expect(modelCounts["EEGNet-EndToEnd"]?.total).toBe(2109);
    expect(models).toHaveLength(7);
    expect(models.map((m) => m.name).sort()).toEqual(modelCatalog.map((m) => m.name).sort());
  });
  it("labels the pilot as two held-out subjects and never as a full-study run", () => {
    expect(pilot.test_subjects).toEqual(["01", "06"]);
    expect(Object.keys(pilotModels).sort()).toEqual(["QM-AdapNet-Lite", "Riemannian-TS-LogReg"]);
    const full = archivedHistory.find((e) => e.kind === "full-study");
    expect(full?.status).toBe("Not executed");
    expect(full?.when).toBeNull();
  });
  it("offers every research document under a unique id", () => {
    expect(new Set(researchDocs.map((d) => d.id)).size).toBe(researchDocs.length);
    expect(researchDocs.some((d) => d.file === "STATISTICAL_ANALYSIS_PLAN.md")).toBe(true);
  });
});

describe("exports and connection checks", () => {
  it("quotes CSV cells that contain commas or quotes", () => {
    expect(toCsv([{ a: 'x,"y"', b: [1, 2], c: null }])).toBe('a,b,c\n"x,""y""",1;2,\n');
  });
  it("blocks a plain-HTTP remote service from an HTTPS page but allows localhost", () => {
    expect(connectionBlocker("http://research.example.org", "https:")).toMatch(/HTTPS/);
    expect(connectionBlocker("http://localhost:8000", "https:")).toBeNull();
    expect(connectionBlocker("https://research.example.org", "https:")).toBeNull();
  });
});
