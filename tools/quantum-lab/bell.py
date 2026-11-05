from model import Op, apply, close, measure_branches, probabilities, run, zero_state

state = run(2, [Op("h", (0,)), Op("cx", (0, 1))])
assert probabilities(state) == {"00": 0.5, "11": 0.5}
assert close(run(1, [Op("h", (0,)), Op("h", (0,))]), zero_state(1))
for result, probability, branch in measure_branches(state, 0):
    if result:
        branch = apply(branch, Op("x", (1,)))
    assert all(((i >> 1) & 1) == 0 for i, a in enumerate(branch) if abs(a) > 1e-10)
    assert abs(probability - 0.5) < 1e-9
print(probabilities(state))
print("PASS interference and measurement feedforward")
