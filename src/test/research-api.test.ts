import { describe, expect, it } from "vitest";
import { modelCatalog, validateServiceUrl } from "@/lib/research-api";

describe("QuantumMind research rules", () => {
  it("keeps the hybrid architecture at 31 shared and 13 adaptive parameters", () => {
    const model = modelCatalog.find((m) => m.name === "QM-AdapNet-Lite");
    expect(model?.shared).toBe("31");
    expect(model?.adaptive).toBe("13");
    expect(model?.parameters).toBe("44");
  });
  it("matches the classical adapter to 44 parameters", () => {
    expect(modelCatalog.find((m) => m.name === "MLP-Adapter-44")?.parameters).toBe("44");
  });
  it("rejects embedded service credentials", () => {
    expect(() => validateServiceUrl("https://user:secret@example.org")).toThrow();
  });
  it("normalizes a plain service address", () => {
    expect(validateServiceUrl("https://research.example.org/")).toBe(
      "https://research.example.org",
    );
  });
});
