"""OpenQASM 3.1 measurement feedforward; this interface emits c[0] first."""
from pathlib import Path
from qdk import openqasm

source = Path(__file__).with_name("feedforward.qasm").read_text()
results = openqasm.run(source, shots=100, seed=7, as_bitstring=True)
assert len(results) == 100
assert set(results) == {"00", "10"}
assert all(bits[1] == "0" for bits in results)
print("PASS OpenQASM 3.1 feedforward: c[1] is zero in all shots")
