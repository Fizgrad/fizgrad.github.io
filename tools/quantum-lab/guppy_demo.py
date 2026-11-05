from guppylang import guppy
from guppylang.std.quantum import qubit, h, cx, measure


@guppy
def bell() -> tuple[bool, bool]:
    first = qubit()
    second = qubit()
    h(first)
    cx(first, second)
    return measure(first).read(), measure(second).read()


bell.check()
package = bell.compile()
assert package is not None
print("PASS Guppy resource checking and HUGR compilation")
