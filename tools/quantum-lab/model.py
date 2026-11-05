"""Small ideal-state model. Basis labels are |q[n-1] ... q[0]>.

Only unitary gates are accepted by run(); measurement branches are explicit.
This is a tutorial model, not a hardware simulator or a quantum SDK.
"""
import cmath
import math
from dataclasses import dataclass


@dataclass(frozen=True)
class Op:
    name: str
    qubits: tuple[int, ...]
    angle: float = 0.0


def zero_state(n):
    if not isinstance(n, int) or not 1 <= n <= 10:
        raise ValueError("This teaching model supports 1..10 qubits")
    return [1 + 0j] + [0j] * ((1 << n) - 1)


def apply(state, op):
    n = len(state).bit_length() - 1
    if 1 << n != len(state) or n < 1:
        raise ValueError("State size must be a power of two")
    arity = {"h": 1, "x": 1, "z": 1, "rz": 1, "cx": 2, "swap": 2}.get(op.name)
    if arity is None or len(op.qubits) != arity:
        raise ValueError("Unsupported operation or invalid arity")
    if len(set(op.qubits)) != arity or any(not 0 <= q < n for q in op.qubits):
        raise ValueError("Invalid or aliased operands")
    result = list(state)
    if op.name in {"cx", "swap"}:
        first, second = op.qubits
        result = [0j] * len(state)
        for index, amplitude in enumerate(state):
            target = index
            if op.name == "cx" and (index >> first) & 1:
                target ^= 1 << second
            if op.name == "swap" and ((index >> first) ^ (index >> second)) & 1:
                target ^= (1 << first) | (1 << second)
            result[target] = amplitude
        return result
    q = op.qubits[0]
    if op.name == "h":
        a = 1 / math.sqrt(2)
        matrix = ((a, a), (a, -a))
    elif op.name == "x":
        matrix = ((0, 1), (1, 0))
    elif op.name == "z":
        matrix = ((1, 0), (0, -1))
    else:
        if not math.isfinite(op.angle):
            raise ValueError("Non-finite rotation")
        matrix = ((cmath.exp(-0.5j * op.angle), 0), (0, cmath.exp(0.5j * op.angle)))
    for index in range(len(state)):
        if index & (1 << q):
            continue
        other = index | (1 << q)
        result[index] = matrix[0][0] * state[index] + matrix[0][1] * state[other]
        result[other] = matrix[1][0] * state[index] + matrix[1][1] * state[other]
    return result


def run(n, operations, state=None):
    initial = zero_state(n)
    result = list(initial if state is None else state)
    if len(result) != len(initial) or not math.isclose(sum(abs(a) ** 2 for a in result), 1, abs_tol=1e-9):
        raise ValueError("Invalid normalized initial state")
    for op in operations:
        result = apply(result, op)
    return result


def probabilities(state):
    n = len(state).bit_length() - 1
    return {format(i, f"0{n}b"): round(abs(a) ** 2, 12) for i, a in enumerate(state) if abs(a) > 1e-10}


def measure_branches(state, q):
    if not 0 <= q < len(state).bit_length() - 1:
        raise ValueError("Invalid measurement qubit")
    branches = []
    for outcome in (0, 1):
        probability = sum(abs(a) ** 2 for i, a in enumerate(state) if (i >> q) & 1 == outcome)
        if probability < 1e-12:
            continue
        projected = [a / math.sqrt(probability) if (i >> q) & 1 == outcome else 0j for i, a in enumerate(state)]
        branches.append((outcome, probability, projected))
    return branches


def close(first, second, allow_global_phase=False):
    if len(first) != len(second):
        return False
    phase = 1
    if allow_global_phase:
        index = next((i for i, a in enumerate(second) if abs(a) > 1e-10), None)
        if index is None:
            return False
        phase = first[index] / second[index]
        if not math.isclose(abs(phase), 1, abs_tol=1e-9):
            return False
    return all(abs(a - phase * b) < 1e-9 for a, b in zip(first, second))


def optimize(operations):
    """Adjacent exact rewrites only; unknown operations act as barriers."""
    output = []
    for op in operations:
        if output and output[-1].name == op.name and output[-1].qubits == op.qubits:
            if op.name in {"h", "x", "z", "cx"}:
                output.pop()
                continue
            if op.name == "rz":
                previous = output.pop()
                combined = previous.angle + op.angle
                if combined != 0:
                    output.append(Op("rz", op.qubits, combined))
                continue
        output.append(op)
    return output


def route_line(n, operations):
    """Bidirectional nearest-neighbor line; returns operations and final layout."""
    logical_to_physical = list(range(n))
    physical_to_logical = list(range(n))
    output = []
    for op in operations:
        if op.name == "cx":
            control, target = op.qubits
            while abs(logical_to_physical[control] - logical_to_physical[target]) > 1:
                first = logical_to_physical[control]
                second = first + (1 if first < logical_to_physical[target] else -1)
                output.append(Op("swap", (first, second)))
                a, b = physical_to_logical[first], physical_to_logical[second]
                physical_to_logical[first], physical_to_logical[second] = b, a
                logical_to_physical[a], logical_to_physical[b] = second, first
        elif op.name not in {"h", "x", "z", "rz"}:
            raise ValueError("Router accepts only h/x/z/rz/cx")
        output.append(Op(op.name, tuple(logical_to_physical[q] for q in op.qubits), op.angle))
    return output, logical_to_physical


def lower_swaps(operations):
    result = []
    for op in operations:
        if op.name == "swap":
            a, b = op.qubits
            result.extend([Op("cx", (a, b)), Op("cx", (b, a)), Op("cx", (a, b))])
        else:
            result.append(op)
    return result


def restore_logical_order(state, layout):
    if sorted(layout) != list(range(len(layout))) or len(state) != 1 << len(layout):
        raise ValueError("Invalid layout")
    logical = [0j] * len(state)
    for physical_index, amplitude in enumerate(state):
        logical_index = sum(((physical_index >> physical) & 1) << q for q, physical in enumerate(layout))
        logical[logical_index] = amplitude
    return logical
