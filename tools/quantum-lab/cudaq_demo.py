import cudaq

cudaq.set_target("qpp-cpu")


@cudaq.kernel
def bell():
    qubits = cudaq.qvector(2)
    h(qubits[0])
    x.ctrl(qubits[0], qubits[1])
    mz(qubits)


counts = cudaq.sample(bell, shots_count=1000)
observed = dict(counts.items())
assert sum(observed.values()) == 1000
assert set(observed) <= {"00", "11"}
print(counts)
