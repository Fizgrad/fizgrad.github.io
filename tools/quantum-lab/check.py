"""Local tutorial tests. Default: stdlib only; --sdks: pinned Python 3.12 SDKs."""
import argparse
import math
import random
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from model import Op, close, measure_branches, optimize, restore_logical_order, route_line, lower_swaps, run

HERE = Path(__file__).resolve().parent


def invoke(name, *args):
    subprocess.run([sys.executable, str(HERE / name), *args], check=True, timeout=120)


def check_model():
    rng = random.Random(7)
    # Every basis column is compared with the same exact phase convention.
    # Includes final layouts that are not self-inverse permutations.
    for n in (2, 3, 4):
        for _ in range(12):
            source = []
            for _ in range(12):
                name = rng.choice(["h", "x", "z", "rz", "cx"])
                qubits = tuple(rng.sample(range(n), 2 if name == "cx" else 1))
                op = Op(name, qubits, rng.uniform(-4, 4) if name == "rz" else 0)
                source.append(op)
                if rng.random() < 0.4:
                    source.append(op)
            optimized = optimize(source)
            routed, layout = route_line(n, optimized)
            native = lower_swaps(routed)
            assert all(op.name != "cx" or abs(op.qubits[0] - op.qubits[1]) == 1 for op in native)
            for basis in range(1 << n):
                initial = [0j] * (1 << n)
                initial[basis] = 1
                reference = run(n, source, initial)
                assert close(reference, run(n, optimized, initial))
                assert close(reference, restore_logical_order(run(n, native, initial), layout))

    # Removing RZ(2pi) discards a phase, which is observable after controlled use.
    original = run(1, [Op("h", (0,))])
    rotated = run(1, [Op("rz", (0,), 2 * math.pi)], original)
    assert not close(original, rotated)
    assert close(original, rotated, allow_global_phase=True)
    assert optimize([Op("rz", (0,), math.pi), Op("rz", (0,), math.pi)]) == [Op("rz", (0,), 2 * math.pi)]
    # Control q0 in superposition, target q1=0: controlled(-I) acts as Z(q0).
    control = run(2, [Op("h", (0,))])
    controlled_minus_identity = [(-a if index & 1 else a) for index, a in enumerate(control)]
    assert not close(control, controlled_minus_identity, allow_global_phase=True)

    # An unused measurement result is still an effect: H; M; H is not H; H.
    measured = measure_branches(original, 0)
    probability_one = sum(p * abs(run(1, [Op("h", (0,))], state)[1]) ** 2 for _, p, state in measured)
    assert math.isclose(probability_one, 0.5)
    assert abs(run(1, [Op("h", (0,)), Op("h", (0,))])[1]) < 1e-10
    barrier = [Op("h", (0,)), Op("measure", (0,)), Op("h", (0,))]
    assert optimize(barrier) == barrier

    for operation in [Op("cx", (0, 0)), Op("h", (2,)), Op("measure", (0,)), Op("rz", (0,), float("nan"))]:
        try:
            run(2, [operation])
        except ValueError:
            pass
        else:
            raise AssertionError(f"Invalid operation accepted: {operation}")
    try:
        route_line(2, [Op("measure", (0,))])
    except ValueError:
        pass
    else:
        raise AssertionError("Router silently accepted measurement")
    print("PASS all-basis rewrite/routing checks, phase and measurement counterexamples", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--sdks", action="store_true", help="Also require and run the pinned SDK examples")
    parser.add_argument("--cudaq", action="store_true", help="Also require CUDA-Q Python and nvq++ CPU examples")
    args = parser.parse_args()
    check_model()
    for name in ("bell.py", "compiler.py", "qec.py"):
        invoke(name)
    if args.sdks:
        if sys.version_info < (3, 12):
            parser.error("Pinned Guppy 1.2 requires Python 3.12+")
        for name in ("qiskit_demo.py", "cirq_demo.py", "pennylane_demo.py", "guppy_demo.py", "qasm_demo.py"):
            invoke(name)
        with tempfile.TemporaryDirectory(prefix="quantum-qir-") as directory:
            qir = str(Path(directory) / "bell.ll")
            invoke("qsharp_demo.py", "--emit-qir", qir)
            if shutil.which("opt"):
                subprocess.run(["opt", "-passes=verify", "-disable-output", qir], check=True, timeout=30)
                print("PASS LLVM structural verification (not a QIR profile or equivalence proof)", flush=True)
            else:
                print("SKIP LLVM structural verification: opt is not installed", flush=True)
        invalid = subprocess.run([sys.executable, str(HERE / "guppy_invalid.py")], capture_output=True, text=True, timeout=120)
        diagnostic = invalid.stdout + invalid.stderr
        assert invalid.returncode != 0 and "Copy violation" in diagnostic, diagnostic
        print("PASS Guppy rejects duplicated non-copyable resource", flush=True)
    if args.cudaq:
        invoke("cudaq_demo.py")
        compiler = shutil.which("nvq++")
        if not compiler:
            raise RuntimeError("--cudaq also requires nvq++ for the C++ example")
        with tempfile.TemporaryDirectory(prefix="quantum-cudaq-") as directory:
            binary = str(Path(directory) / "bell")
            subprocess.run([compiler, "--target=qpp-cpu", str(HERE / "cudaq_demo.cpp"), "-o", binary], check=True, timeout=120)
            subprocess.run([binary], check=True, timeout=120)
        print("PASS CUDA-Q Python and C++ CPU examples", flush=True)


if __name__ == "__main__":
    main()
