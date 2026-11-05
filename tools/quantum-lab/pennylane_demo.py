import math
import pennylane as qml

device = qml.device("default.qubit", wires=2, shots=None)


@qml.qnode(device)
def energy(theta):
    qml.RY(theta, wires=0)
    qml.CNOT(wires=[0, 1])
    return qml.expval(qml.PauliZ(0))


theta = 0.4
shift_gradient = (energy(theta + math.pi / 2) - energy(theta - math.pi / 2)) / 2
assert abs(energy(theta) - math.cos(theta)) < 1e-9
assert abs(shift_gradient + math.sin(theta)) < 1e-9
print("PASS PennyLane expectation and parameter-shift gradient")
