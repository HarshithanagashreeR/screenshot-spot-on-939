import torch
from torch import nn

class MLPAdapter44(nn.Module):
    """6→6 nonlinear layer (42), pooled output scale and bias (2)."""
    def __init__(self):
        super().__init__()
        self.hidden = nn.Linear(6, 6)
        self.scale = nn.Parameter(torch.ones(1))
        self.bias = nn.Parameter(torch.zeros(1))
        assert sum(p.numel() for p in self.parameters() if p.requires_grad) == 44

    def forward(self, x):
        return torch.tanh(self.hidden(x)).mean(-1) * self.scale + self.bias
