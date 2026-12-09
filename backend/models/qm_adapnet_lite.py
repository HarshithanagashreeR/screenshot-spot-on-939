"""Genuine six-qubit PennyLane statevector model with 31 + 13 trainables.
Design instantiation: two RY/RZ layers (24), input gains (6), shared offset (1);
adaptive encoding shifts (6), Z-readout weights (6), output bias (1).
The brief does not specify gate-level parameter allocation: this choice is documented,
not claimed to reproduce an unavailable original architecture.
"""
import pennylane as qml
import torch
from torch import nn

class QuantumAdapter(nn.Module):
    def __init__(self, entangled=True):
        super().__init__()
        self.angles = nn.Parameter(torch.randn(2, 6, 2) * .05)
        self.gains = nn.Parameter(torch.ones(6))
        self.shared_offset = nn.Parameter(torch.zeros(1))
        self.shifts = nn.Parameter(torch.zeros(6))
        self.readout = nn.Parameter(torch.ones(6) / 6)
        self.bias = nn.Parameter(torch.zeros(1))
        dev = qml.device("default.qubit", wires=6, shots=None)
        @qml.qnode(dev, interface="torch", diff_method="backprop")
        def circuit(inputs, angles):
            for wire in range(6):
                qml.RY(inputs[wire], wires=wire)
            for layer in range(2):
                for wire in range(6):
                    qml.RY(angles[layer, wire, 0], wires=wire)
                    qml.RZ(angles[layer, wire, 1], wires=wire)
                if entangled:
                    for wire in range(6):
                        qml.CNOT(wires=[wire, (wire + 1) % 6])
            return tuple(qml.expval(qml.PauliZ(wire)) for wire in range(6))
        self.circuit = circuit
        assert self.parameter_counts() == {"shared": 31, "adaptive": 13, "total": 44}

    def parameter_counts(self):
        shared = sum(p.numel() for p in [self.angles, self.gains, self.shared_offset])
        adaptive = sum(p.numel() for p in [self.shifts, self.readout, self.bias])
        return {"shared": shared, "adaptive": adaptive, "total": shared + adaptive}

    def forward(self, x):
        encoded = torch.pi * torch.tanh(x * self.gains + self.shifts + self.shared_offset)
        outputs = [torch.stack(self.circuit(row, self.angles)) for row in encoded]
        return (torch.stack(outputs).to(x.dtype) * self.readout).sum(-1) + self.bias
