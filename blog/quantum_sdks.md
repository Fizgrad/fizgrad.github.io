# Qiskit Cirq 与 PennyLane 从电路构造到采样

SDK 里的电路对象保存一份程序描述。调用 `h(0)` 向对象添加指令，随后由编译和执行接口将这些指令交给模拟器或硬件。

# 1. 用 Qiskit 构造并采样 Bell 电路

```python
from qiskit import QuantumCircuit
from qiskit.primitives import StatevectorSampler

circuit = QuantumCircuit(2)
circuit.h(0)
circuit.cx(0, 1)
circuit.measure_all()

result = StatevectorSampler(seed=7).run([circuit], shots=1000).result()
counts = result[0].data.meas.get_counts()
print(counts)
```

`QuantumCircuit(2)` 创建两个程序量子比特；`measure_all()` 添加测量并创建经典结果寄存器 `meas`；Sampler 执行采样。返回值按提交条目组织，`result[0]` 保存第一项程序的全部采样结果。

`StatevectorSampler` 在本地按理想状态向量生成样本，适合这里的末端测量电路。00、11 的次数在有限采样中围绕各占一半的概率波动。中途测量反馈可以通过后面的 OpenQASM 与运行时示例学习。

完整示例 [qiskit_demo.py](../tools/quantum-lab/qiskit_demo.py) 还检查原生门和布局后的语义：

```bash
python tools/quantum-lab/qiskit_demo.py
```

# 2. 状态向量与采样结果

```python
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

unitary_part = QuantumCircuit(2)
unitary_part.h(0)
unitary_part.cx(0, 1)
state = Statevector.from_instruction(unitary_part)
print(state.probabilities_dict())
```

这个例子直接计算测量前的理想概率，输出由状态振幅精确求得。Sampler 再以这些概率生成有限数量的样本，真实 QPU 则通过重复制备和测量产生样本。

对一般含测量、复位或噪声的程序，单个酉矩阵或纯态向量可能不足以描述完整行为。选择模拟方法时，需要明确是在计算状态、采样分支，还是模拟混合态与噪声。

# 3. 将电路编译到目标

```python
from qiskit import QuantumCircuit, transpile

source = QuantumCircuit(3)
source.h(0)
source.cx(0, 2)
compiled = transpile(
    source,
    basis_gates=["rz", "sx", "x", "cx"],
    coupling_map=[[0, 1], [1, 0], [1, 2], [2, 1]],
    initial_layout=[0, 1, 2],
    optimization_level=2,
    seed_transpiler=7,
)
```

目标是一个双向近邻链，输入却请求 q0 与 q2 交互。编译器需要调整布局或插入连接操作，并把 H 等操作转成目标门集。

`optimization_level` 选择编译策略，级别越高通常会投入更多搜索和变换；随机种子帮助复现启发式结果。这里的 Coupling Map 与门集描述连接和操作能力，更完整的 Target 还可以加入校准与时长信息。

配套脚本使用 `Operator.from_circuit(compiled)` 解释初始与最终布局，把算符恢复到程序量子位顺序后，比较编译前后的酉操作。[Qiskit Transpiler 与 Target](https://quantum.cloud.ibm.com/docs/en/guides/transpile)

# 4. 用 Cirq 表达同一件事

```python
import cirq

first, second = cirq.LineQubit.range(2)
circuit = cirq.Circuit(
    cirq.H(first),
    cirq.CNOT(first, second),
    cirq.measure(first, second, key="bits"),
)
samples = cirq.Simulator(seed=7).run(circuit, repetitions=1000)
print(samples.measurements["bits"])
```

Cirq 区分 Gate 与 Operation：H 是可作用的门，`H(first)` 是把它应用到指定资源的一次操作。这里结果数组的每一行是一份样本，每列对应测量调用中指定的量子比特顺序。

`LineQubit` 为量子位提供线性排列的命名与结构。设备定义和目标校验进一步规定允许的门、连接及操作位置。[Cirq 基础](https://quantumai.google/cirq/start/basics)

完整文件为 [cirq_demo.py](../tools/quantum-lab/cirq_demo.py)。

# 5. PennyLane 的 QNode 与期望值

PennyLane 经常围绕参数化程序和目标函数组织计算。QNode 把量子函数与设备接口连接起来：

```python
import pennylane as qml

device = qml.device("default.qubit", wires=2, shots=None)

@qml.qnode(device)
def energy(theta):
    qml.RY(theta, wires=0)
    qml.CNOT(wires=[0, 1])
    return qml.expval(qml.PauliZ(0))
```

这里的 θ 是旋转角度，Z 的期望值为 `cos(θ)`。`shots=None` 让此模拟设备直接进行解析计算；有限 Shots 模式通过样本均值估计同一个期望值。

对这个由 RY 参数化的例子，可以用 Parameter Shift，参数位移，计算梯度：

$$
\frac{dE}{d\theta}=\frac{E(\theta+\pi/2)-E(\theta-\pi/2)}2.
$$

本例的 RY 生成元具有两个相差 1 的本征值，对应上面的 ±π/2 位移与 1/2 系数。其他门按各自的生成元谱和参数约定推导位移规则。有限 Shots 下，函数值和梯度都带有采样波动。[pennylane_demo.py](../tools/quantum-lab/pennylane_demo.py) 同时检查本例期望值与梯度。

# 6. Catalyst 把混合工作流送入编译系统

Catalyst 的 `qjit` 入口可将受支持的 PennyLane 量子经典工作流捕获并编译。其体系结构涉及 JAX 表示、MLIR 的经典与量子表示，以及 LLVM/QIR 与运行时接口。

Catalyst 在捕获阶段区分静态 Python 计算与受支持的动态控制，在 IR 中记录量子操作、参数和结果依赖，再将它们降低到执行接口。自动微分与编译缓存也沿这条流程组织。[Catalyst 架构](https://docs.pennylane.ai/projects/catalyst/en/stable/dev/architecture.html)

# 7. 对齐执行条件

比较三个 SDK 时，统一状态准备、测量基、位序、Shot 数、噪声模型和目标操作集。解析期望值比较数值与计算开销，有限采样比较样本数量、误差与运行时间。

接下来阅读[量子 IR](post.html?slug=quantum_ir)或 [CUDA-Q 混合编程](post.html?slug=quantum_cudaq)。[返回专题总览](post.html?slug=quantum_architecture)。
