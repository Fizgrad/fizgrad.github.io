from model import Op, close, lower_swaps, optimize, restore_logical_order, route_line, run

source = [Op("h", (0,)), Op("h", (0,)), Op("h", (0,)), Op("cx", (0, 2)),
          Op("rz", (2,), 0.2), Op("rz", (2,), 0.3)]
optimized = optimize(source)
routed, layout = route_line(3, optimized)
native = lower_swaps(routed)
for basis in range(8):
    state = [complex(i == basis) for i in range(8)]
    expected = run(3, source, state)
    actual = restore_logical_order(run(3, native, state), layout)
    assert close(expected, actual)  # Common, exact phase convention across columns.
assert all(op.name != "cx" or abs(op.qubits[0] - op.qubits[1]) == 1 for op in native)
print("source:", len(source), "optimized:", len(optimized), "native:", len(native))
print("logical -> physical:", layout)
print("PASS all basis inputs, final permutation and adjacent couplings")
