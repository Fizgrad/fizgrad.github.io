import cirq

first, second = cirq.LineQubit.range(2)
circuit = cirq.Circuit(cirq.H(first), cirq.CNOT(first, second), cirq.measure(first, second, key="bits"))
result = cirq.Simulator(seed=7).run(circuit, repetitions=1000)
rows = result.measurements["bits"]
assert len(rows) == 1000 and all(a == b for a, b in rows)
print("PASS Cirq Bell samples and explicit measurement columns")
