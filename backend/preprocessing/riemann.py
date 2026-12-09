"""Training-only affine-invariant covariance reference and tangent-space map."""
import numpy as np
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.covariance import LedoitWolf

def matrix_power(a, power):
    w, v = np.linalg.eigh(a)
    return (v * np.maximum(w, 1e-12) ** power) @ v.T

def matrix_log(a):
    w, v = np.linalg.eigh(a)
    return (v * np.log(np.maximum(w, 1e-12))) @ v.T

def matrix_exp(a):
    w, v = np.linalg.eigh(a)
    return (v * np.exp(w)) @ v.T

def covariances(x):
    return np.array([LedoitWolf().fit(np.asarray(epoch.T, dtype=np.float64)).covariance_ for epoch in x])

class TangentSpace(BaseEstimator, TransformerMixin):
    def fit(self, x, y=None):
        # Float32 covariance inputs cannot reliably meet the 1e-8 convergence criterion.
        x = np.asarray(x, dtype=np.float64)
        ref = np.mean(x, axis=0)
        for _ in range(100):
            inv = matrix_power(ref, -.5)
            delta = np.mean([matrix_log(inv @ c @ inv) for c in x], axis=0)
            if np.linalg.norm(delta) < 1e-8:
                break
            root = matrix_power(ref, .5)
            ref = root @ matrix_exp(delta) @ root
        else:
            raise ValueError("Riemannian mean did not converge")
        self.reference_ = ref
        self.inverse_ = matrix_power(ref, -.5)
        return self

    def transform(self, x):
        x = np.asarray(x, dtype=np.float64)
        rows, cols = np.triu_indices(x.shape[1])
        weights = np.where(rows == cols, 1, np.sqrt(2))
        return np.array([matrix_log(self.inverse_ @ c @ self.inverse_)[rows, cols] * weights for c in x])
