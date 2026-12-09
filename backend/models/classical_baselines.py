from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.linear_model import LogisticRegression
from backend.preprocessing.riemann import TangentSpace

def classical_model(name, seed):
    if name == "RBF-SVM-TS":
        return make_pipeline(TangentSpace(), StandardScaler(), SVC(C=1, kernel="rbf", probability=True, random_state=seed))
    if name == "Riemannian-TS-LogReg":
        return make_pipeline(TangentSpace(), StandardScaler(), LogisticRegression(C=1, max_iter=2000, random_state=seed))
    if name == "LogReg-6D":
        return make_pipeline(StandardScaler(), LogisticRegression(C=1, max_iter=2000, random_state=seed))
    raise ValueError(f"Unknown model: {name}")
