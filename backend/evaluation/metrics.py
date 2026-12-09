import itertools
import numpy as np
from scipy.stats import wilcoxon
from sklearn.metrics import accuracy_score, balanced_accuracy_score, precision_score, recall_score, f1_score, roc_auc_score, confusion_matrix, roc_curve

def calculate(y, prediction, probability):
    if not len(y) or len(y) != len(prediction) or len(y) != len(probability):
        raise ValueError("Aligned nonempty prediction arrays required")
    if not np.isfinite(probability).all() or np.any((probability < 0) | (probability > 1)):
        raise ValueError("Invalid probability array")
    valid_auc = len(np.unique(y)) == 2
    fpr, tpr, _ = roc_curve(y, probability) if valid_auc else ([], [], [])
    return {"accuracy": float(accuracy_score(y, prediction)), "balanced_accuracy": float(balanced_accuracy_score(y, prediction)), "precision": float(precision_score(y, prediction, zero_division=0)), "recall": float(recall_score(y, prediction, zero_division=0)), "f1": float(f1_score(y, prediction, zero_division=0)), "roc_auc": float(roc_auc_score(y, probability)) if valid_auc else None, "confusion_matrix": confusion_matrix(y, prediction, labels=[0, 1]).tolist(), "roc": {"fpr": list(fpr), "tpr": list(tpr)}}

def comparisons(model_scores):
    tests = []
    for a, b in itertools.combinations(sorted(model_scores), 2):
        left, right = model_scores[a], model_scores[b]
        if len(left) != 8 or len(right) != 8:
            continue
        p = 1.0 if np.array_equal(left, right) else float(wilcoxon(left, right, zero_method="wilcox").pvalue)
        tests.append({"model_a": a, "model_b": b, "p": p})
    order = sorted(range(len(tests)), key=lambda i: tests[i]["p"])
    previous = 0.0
    for rank, i in enumerate(order):
        previous = max(previous, min(1.0, tests[i]["p"] * (len(tests) - rank)))
        tests[i]["holm_p"] = previous
        tests[i]["significant"] = previous < .05
    return tests
