from guppylang import guppy
from guppylang.std.builtins import owned
from guppylang.std.quantum import qubit


@guppy
def duplicate(q: qubit @ owned) -> tuple[qubit, qubit]:
    return q, q


duplicate.check()  # Expected compilation failure: one resource returned twice.
