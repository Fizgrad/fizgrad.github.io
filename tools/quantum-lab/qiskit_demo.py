from qiskit import QuantumCircuit, transpile
from qiskit.primitives import StatevectorSampler
from qiskit.quantum_info import Operator, Statevector

bell = QuantumCircuit(2)
bell.h(0)
bell.cx(0, 1)
assert Statevector.from_instruction(bell).probabilities_dict().keys() == {"00", "11"}
measured = bell.copy()
measured.measure_all()
counts = StatevectorSampler(seed=7).run([measured], shots=1000).result()[0].data.meas.get_counts()
assert set(counts) <= {"00", "11"} and sum(counts.values()) == 1000

source = QuantumCircuit(3)
source.h(0)
source.cx(0, 2)
compiled = transpile(source, basis_gates=["rz", "sx", "x", "cx"],
                     coupling_map=[[0, 1], [1, 0], [1, 2], [2, 1]],
                     initial_layout=[0, 1, 2], optimization_level=2, seed_transpiler=7)
assert Operator(source).equiv(Operator.from_circuit(compiled))
assert set(compiled.count_ops()) <= {"rz", "sx", "x", "cx"}
for instruction in compiled.data:
    if instruction.operation.name == "cx":
        a, b = [compiled.find_bit(q).index for q in instruction.qubits]
        assert abs(a - b) == 1
print("Bell counts:", counts)
print("compiled operations:", dict(compiled.count_ops()))
print("final layout:", compiled.layout)
print("PASS Qiskit sampling, target gates and layout-aware equivalence")
