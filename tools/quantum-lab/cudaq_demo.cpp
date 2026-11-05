#include <cudaq.h>

struct Bell {
    void operator()() __qpu__ {
        cudaq::qvector qubits(2);
        h(qubits[0]);
        x<cudaq::ctrl>(qubits[0], qubits[1]);
        mz(qubits);
    }
};

int main() {
    auto counts = cudaq::sample(1000, Bell{});
    counts.dump();
}
