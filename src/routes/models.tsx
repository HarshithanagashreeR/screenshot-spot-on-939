import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { FileCode2, ShieldCheck } from "lucide-react";
import { Banner, KeyValues, PageHeading, SectionHead } from "@/components/research/bits";
import { CircuitDiagram, ModelStatus } from "@/components/research/overview";
import { models, pilot, pilotModels, records } from "@/lib/research-records";

const searchSchema = z.object({ group: z.string().optional(), model: z.string().optional() });

export const Route = createFileRoute("/models")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Model architectures — QuantumMind" },
      { name: "description", content: "Seven implemented EEG models: a 44-parameter hybrid quantum adapter, its unentangled ablation, a parameter-matched MLP and classical and Riemannian baselines." },
      { property: "og:title", content: "Model architectures — QuantumMind" },
      { property: "og:description", content: "Architecture, verified parameter counts and implementation status of the seven QuantumMind models." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ModelsPage,
});

const groups = [
  { value: undefined, label: "All models" },
  { value: "quantum", label: "Quantum" },
  { value: "neural", label: "Neural" },
  { value: "classical", label: "Classical" },
];

function ModelsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const shown = models.filter((m) => !search.group || m.group === search.group);
  const circuit = pilot.quantum_circuit;
  return (
    <>
      <PageHeading title="Model architectures" description="Seven genuine implementations. Parameter counts are computed from the model code, not typed in." />
      <div className="toolbar">
        <div className="chips" role="group" aria-label="Model type">
          {groups.map((g) => (
            <button
              key={g.label}
              type="button"
              className={`chip ${search.group === g.value ? "active" : ""}`}
              aria-pressed={search.group === g.value}
              onClick={() => void navigate({ to: ".", search: (prev) => ({ ...prev, group: g.value }), replace: true })}
            >
              {g.label}
            </button>
          ))}
        </div>
        <span className="small-label">{shown.length} OF 7 MODELS</span>
      </div>
      <div className="model-grid">
        {shown.map((m) => {
          const replay = pilotModels[m.name]?.checkpoint_replay;
          return (
            <article key={m.name} id={m.name} className={`model-card ${search.model === m.name ? "focused" : ""}`}>
              <header>
                <div>
                  <h2>
                    <span className={`model-mark ${m.group}`} />
                    {m.name}
                  </h2>
                  <p>{m.type}</p>
                </div>
                <ModelStatus model={m} />
              </header>
              <p className="model-detail">{m.detail}</p>
              <KeyValues
                rows={[
                  { label: "Trainable parameters", value: <span className="mono">{m.countLabel}{m.shared !== "—" ? ` (${m.shared} shared + ${m.adaptive} adaptive)` : ""}</span> },
                  { label: "Count verified by", value: m.countBasis },
                  { label: "Library", value: m.implementation },
                  { label: "Qubits", value: m.qubits === "—" ? "None" : m.qubits },
                  { label: "Role in the frozen plan", value: m.role },
                  {
                    label: "Real-data verification",
                    value: replay
                      ? `Pilot checkpoint replayed on ${replay.epochs} held-out epochs · max probability error ${replay.max_absolute_probability_error}`
                      : "Not yet run on real EEG",
                  },
                ]}
              />
              <footer>
                <FileCode2 size={13} />
                <span className="mono">{m.source}</span>
              </footer>
            </article>
          );
        })}
      </div>
      <div className="results-grid">
        <section className="doc-section">
          <h2>Exact parameter allocation</h2>
          <p>
            <strong>Quantum adapters · 44:</strong> 24 RY/RZ rotation angles + 6 encoding gains + 1 shared offset = 31
            shared. 6 encoding shifts + 6 readout weights + 1 bias = 13 adaptive.
          </p>
          <p>
            <strong>MLP adapter · 44:</strong> a 6→6 affine layer (36 weights + 6 biases), nonlinear pooling, and 2 scalar
            output parameters.
          </p>
          <p>
            <strong>Backbone:</strong> EEGNet-8,2 with {records.models["EEGNet-EndToEnd"].total.toLocaleString("en-US")} learnable
            parameters, trained on each fold's training subjects and then frozen for the adapters. It is disclosed
            separately and is not part of the 44-parameter match.
          </p>
          <p>
            The gate allocation is this project's explicit instantiation; no original circuit or pretrained weights were
            supplied, so nothing here claims to reproduce an earlier model.
          </p>
        </section>
        <section className="doc-section">
          <h2>Six-qubit circuit, as measured</h2>
          <CircuitDiagram />
          <KeyValues
            rows={[
              { label: "Simulator", value: `${circuit.device} · statevector · no shots` },
              { label: "Differentiation", value: `${circuit.diff_method} (${circuit.interface})` },
              { label: "Qubits · gates · depth", value: `${circuit.wires} · ${circuit.num_gates} · ${circuit.depth}` },
              { label: "Gate types", value: Object.entries(circuit.gate_types).map(([g, n]) => `${n} ${g}`).join(" · ") },
              { label: "Readout", value: `${circuit.observables} Pauli-Z expectations` },
              { label: "Gradient check", value: `L1 norm ${pilot.quantum_gradient_l1.toFixed(4)} on real pilot data` },
            ]}
          />
          <p>The unentangled ablation uses the same layers with every CNOT removed; its circuit was not measured separately.</p>
        </section>
      </div>
      <Banner icon={ShieldCheck} title="Backbone training is confined to each training fold">
        Held-out subjects never enter backbone training, channel scaling, latent scaling or the tangent-space reference.
        See the <Link to="/docs" search={{ doc: "implementation" }} className="table-link">implementation report</Link>.
      </Banner>
    </>
  );
}
