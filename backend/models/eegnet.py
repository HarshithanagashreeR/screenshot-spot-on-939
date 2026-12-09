"""EEGNet-8,2 for 14 × 256 input; supervised six-dimensional bottleneck."""
import torch
from torch import nn

class EEGNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(1, 8, (1, 64), padding="same", bias=False), nn.BatchNorm2d(8),
            nn.Conv2d(8, 16, (14, 1), groups=8, bias=False), nn.BatchNorm2d(16), nn.ELU(),
            nn.AvgPool2d((1, 4)), nn.Dropout(.25),
            nn.Conv2d(16, 16, (1, 16), padding="same", groups=16, bias=False),
            nn.Conv2d(16, 16, (1, 1), bias=False), nn.BatchNorm2d(16), nn.ELU(),
            nn.AvgPool2d((1, 8)), nn.Dropout(.25), nn.Flatten())
        self.bottleneck = nn.Linear(128, 6)
        self.classifier = nn.Linear(6, 1)

    def encode(self, x):
        return self.bottleneck(self.features(x.unsqueeze(1)))

    def forward(self, x):
        return self.classifier(self.encode(x)).squeeze(-1)

    def freeze(self):
        self.eval()
        for p in self.parameters():
            p.requires_grad_(False)
        return self
