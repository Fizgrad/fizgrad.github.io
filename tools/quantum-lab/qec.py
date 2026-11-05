"""Ideal three-data-qubit bit-flip code, with two explicit syndrome ancillas."""
import math
from model import Op, close, measure_branches, run

initial = [0j] * 32
initial[0] = math.cos(0.37)
initial[1] = 1j * math.sin(0.37)
encode = [Op("cx", (0, 1)), Op("cx", (0, 2))]
checks = [Op("cx", (0, 3)), Op("cx", (1, 3)), Op("cx", (1, 4)), Op("cx", (2, 4))]
syndromes = {(0, 0): None, (1, 0): 0, (1, 1): 1, (0, 1): 2}


def recover(error):
    state = run(5, encode + error + checks, initial)
    recovered = []
    for first, p1, state1 in measure_branches(state, 3):
        for second, p2, state2 in measure_branches(state1, 4):
            correction = syndromes[first, second]
            operations = [] if correction is None else [Op("x", (correction,))]
            operations += [Op("x", (q,)) for q, bit in [(3, first), (4, second)] if bit]
            operations += list(reversed(encode))
            recovered.append((p1 * p2, run(5, operations, state2)))
    return recovered


for error in [[], [Op("x", (0,))], [Op("x", (1,))], [Op("x", (2,))]]:
    results = recover(error)
    assert abs(sum(p for p, state in results) - 1) < 1e-9
    assert all(close(state, initial) for p, state in results)
assert any(not close(state, initial, allow_global_phase=True) for p, state in recover([Op("z", (0,))]))
print("PASS zero/one X errors corrected; phase-error counterexample retained")
