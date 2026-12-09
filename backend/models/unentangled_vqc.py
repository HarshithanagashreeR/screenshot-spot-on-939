from backend.models.qm_adapnet_lite import QuantumAdapter

class UnentangledVQC(QuantumAdapter):
    def __init__(self):
        super().__init__(entangled=False)
