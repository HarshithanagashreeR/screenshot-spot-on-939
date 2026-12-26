import { Link } from "@tanstack/react-router";
import { Atom, Check, CircleDashed, Info } from "lucide-react";
import { models, type ResearchModel } from "@/lib/research-records";

export function ModelStatus({ model }: { model: ResearchModel }) {
  return model.pilotExecuted ? (
    <span className="badge green" title="Trained and evaluated in the real-data pilot; checkpoint replay matched exactly">
      <Check size={11} />
      Implemented · pilot-executed
    </span>
  ) : (
    <span className="badge" title="Source implemented and unit-tested on synthetic fixtures; not yet run on real EEG">
      <CircleDashed size={11} />
      Implemented · unit-tested
    </span>
  );
}

export function ModelTable({ rows = models }: { rows?: ResearchModel[] }) {
  return (
    <div className="panel">
      <div className="table-wrap">
        <table className="research-table wrap">
          <thead>
            <tr>
              <th>Model architecture</th>
              <th>Trainable parameters</th>
              <th>Qubits</th>
              <th>Role in the frozen plan</th>
              <th>Implementation status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((model) => (
              <tr key={model.name} className={model.name === "QM-AdapNet-Lite" ? "featured" : ""}>
                <td>
                  <div className="model-title">
                    <span className={`model-mark ${model.group}`} />
                    <Link to="/models" search={{ model: model.name }} className="table-link">
                      {model.name}
                    </Link>
                    {model.name === "QM-AdapNet-Lite" && <Atom size={13} className="text-primary" />}
                  </div>
                  <div className="model-type">{model.type}</div>
                </td>
                <td>
                  <span className="mono">{model.countLabel}</span>
                  {model.shared !== "—" && (
                    <div className="model-type">
                      {model.shared} shared + {model.adaptive} adaptive
                    </div>
                  )}
                </td>
                <td className="mono">{model.qubits}</td>
                <td>{model.role}</td>
                <td>
                  <ModelStatus model={model} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-footer">
        <Info size={13} />
        Parameter counts describe the implemented architectures. They are not performance results.
      </div>
    </div>
  );
}

export function CircuitDiagram() {
  return (
    <svg
      className="circuit"
      viewBox="0 0 280 162"
      role="img"
      aria-label="Six-qubit circuit schematic: input encoding, variational rotations, cyclic entanglement, and Pauli-Z readout"
    >
      <title>QM-AdapNet-Lite circuit schematic</title>
      {Array.from({ length: 6 }, (_, i) => {
        const y = 20 + i * 23;
        return (
          <g key={i}>
            <text x="0" y={y + 3} fill="currentColor" fontSize="9" fontFamily="monospace">
              q{i}
            </text>
            <path d={`M22 ${y} H274`} stroke="currentColor" strokeWidth=".7" opacity=".5" />
            <rect x="32" y={y - 8} width="27" height="16" rx="2" fill="var(--accent)" stroke="currentColor" strokeWidth=".7" />
            <text x="45.5" y={y + 3} textAnchor="middle" fill="currentColor" fontSize="8">
              Rᵧ
            </text>
            <rect x="76" y={y - 8} width="48" height="16" rx="2" fill="var(--accent)" stroke="currentColor" strokeWidth=".7" />
            <text x="100" y={y + 3} textAnchor="middle" fill="currentColor" fontSize="8">
              Rᵧ R𝓏
            </text>
            <rect x="155" y={y - 8} width="52" height="16" rx="2" fill="var(--card)" stroke="currentColor" strokeWidth=".7" strokeDasharray="2 2" />
            <text x="181" y={y + 3} textAnchor="middle" fill="currentColor" fontSize="7">
              CNOT
            </text>
            <rect x="242" y={y - 8} width="24" height="16" rx="2" fill="var(--accent)" stroke="currentColor" strokeWidth=".7" />
            <text x="254" y={y + 3} textAnchor="middle" fill="currentColor" fontSize="8">
              ⟨Z⟩
            </text>
          </g>
        );
      })}
      <path d="M212 20 H222 V135 H212" stroke="currentColor" strokeWidth=".8" fill="none" />
      <text x="43" y="157" textAnchor="middle" fill="var(--muted-foreground)" fontSize="7">
        Encode
      </text>
      <text x="150" y="157" textAnchor="middle" fill="var(--muted-foreground)" fontSize="7">
        2 layers · cyclic ring
      </text>
      <text x="254" y="157" textAnchor="middle" fill="var(--muted-foreground)" fontSize="7">
        Readout
      </text>
    </svg>
  );
}
