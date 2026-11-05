from pathlib import Path
import argparse
from qdk import TargetProfile, qsharp

source = Path(__file__).with_name("bell.qs").read_text()
qsharp.init(target_profile=TargetProfile.Base)
qsharp.eval(source)
results = qsharp.run("QuantumBlog.Bell()", shots=100)
assert all(a == b for a, b in results)
assert all(str(r) == "One" for r in qsharp.run("QuantumBlog.CheckCompositions()", shots=10))
qir = str(qsharp.compile("QuantumBlog.Bell()"))
assert "__quantum__qis__h__body" in qir and "__quantum__qis__cx__body" in qir
parser = argparse.ArgumentParser()
parser.add_argument("--emit-qir", type=Path)
args = parser.parse_args()
if args.emit_qir:
    args.emit_qir.write_text(qir)
print("PASS Q# Bell, adjoint/controlled/within-apply composition, and Base-profile QIR")
