import { createFileRoute } from "@tanstack/react-router";
import { ResearchWorkspace } from "@/components/research/workspace";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QuantumMind — EEG Research Workspace" },
      {
        name: "description",
        content:
          "Reproducible subject-independent EEG evaluation with parameter-matched quantum, classical and Riemannian models. Real data and transparent experimental provenance.",
      },
      { property: "og:title", content: "QuantumMind — EEG Research Workspace" },
      {
        property: "og:description",
        content:
          "An academic workspace for genuine EEG experiments, dataset validation and reproducible quantum-classical evaluation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResearchWorkspace,
});
