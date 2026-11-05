# CUDA-Q 量子内核与异构执行

CUDA-Q 用 C++ 或 Python 的量子 Kernel 表达量子计算，并把它接入经典应用。Kernel 在这里是量子程序单元，由选定的模拟器或 QPU 目标执行；主机负责参数准备与结果处理。

# 1. 从 Python 内核开始

```python
import cudaq

cudaq.set_target("qpp-cpu")

@cudaq.kernel
def bell():
    qubits = cudaq.qvector(2)
    h(qubits[0])
    x.ctrl(qubits[0], qubits[1])
    mz(qubits)

print(cudaq.sample(bell, shots_count=1000))
```

`qvector` 表达量子资源集合，h 是 Hadamard 操作，受控 x 表达 CNOT，mz 表达 Z 基测量。装饰器使函数体进入 CUDA-Q 编译流程，将这些操作记录为量子程序。

`sample` 执行采样并返回经典计数。这里显式选择 CPU 状态向量模拟器，不需要把程序发送到量子云。[CPU 模拟目标](https://nvidia.github.io/cuda-quantum/latest/using/backends/sims/svsims.html)

# 2. C++ 中的量子内核

```cpp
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
```

`__qpu__` 标出量子编译入口。编译器分离量子程序描述与主机逻辑，再针对所选目标处理；GPU 模拟目标中的线程组织由模拟器实现。

源码保存在 [cudaq_demo.cpp](../tools/quantum-lab/cudaq_demo.cpp)。安装 CUDA-Q 的 C++ 工具链后构建：

```bash
nvq++ --target=qpp-cpu tools/quantum-lab/cudaq_demo.cpp -o /tmp/cudaq-bell
/tmp/cudaq-bell
```

`nvq++` 驱动量子内核编译、主机代码生成与链接，并加载所选目标需要的库和插件。[CUDA-Q 示例与执行接口](https://nvidia.github.io/cuda-quantum/latest/specification/cudaq/examples.html)

# 3. CPU GPU QPU 分别在做什么

```mermaid
flowchart TD
    H["经典应用<br/>参数、优化器、结果处理"] --> K["量子 Kernel 的编译与调用"]
    K --> C["CPU 模拟器<br/>经典状态表示"]
    K --> G["GPU 模拟器<br/>加速经典模拟"]
    K --> Q["QPU 后端<br/>实际量子器件执行"]
    C --> R["经典结果"]
    G --> R
    Q --> R
    R --> H
```

GPU 模拟器使用经典存储表示量子状态，并并行计算门操作、概率或相关结构。QPU 目标则把操作交给实际量子器件，通过测量返回结果。

目标描述给出可用操作、控制流、精度、资源和结果接口。切换目标后，编译器据此选择变换和执行路径。[目标选择与运行](https://nvidia.github.io/cuda-quantum/latest/using/basics/run_kernel.html)

# 4. 内核边界与经典参数

主机可以计算旋转角度，再传入参数化 Kernel。编译器需要区分结构固定、数值可绑定的参数，以及会改变程序形状的静态信息。

优化循环的时间包括编译、状态准备、采样和经典优化器计算。性能记录分别统计首次编译、缓存命中、数据移动、排队和执行，便于定位主要开销。

中途测量驱动的分支在量子内核内表达，执行时由支持该能力的目标保留当前量子状态并完成条件反馈。主机参数更新则在 Kernel 调用之间进行。

# 5. 多层编译表示

CUDA-Q 使用编译基础设施描述经典与量子部分，在不同抽象层执行分析、优化和降低。量子资源、受控操作、测量结果和经典循环都需要被正确表示。

量子操作通过资源依赖和效果模型表达状态变化。两个门使用同一资源时，编译器结合操作代数和依赖关系决定顺序；经典部分仍可使用对应的常量传播、循环和控制流优化。

工具链根据目标接口选择后续表示，逐步将资源、受控操作、测量结果和经典控制落实到执行调用。见[量子程序表示](post.html?slug=quantum_ir)。

# 6. CUDA-Q Logical 的职责

CUDA-Q Logical 是面向容错工作负载的预览层，可以配置纠错码、逻辑布局、操作实现与资源估计，并对支持的路径生成更具体的执行表示。

它把“算法需要什么逻辑操作”与“某种架构如何保护并实现这些操作”分开，便于比较编码和系统选择。改变码距、工厂数量或物理误差假设，会改变计算所需的空间和时间。

资源估计以所配置的物理误差、编码、工厂和操作协议为输入，输出该假设下的空间、时间及资源需求。Logical 目前以预览接口提供这些能力。[CUDA-Q Logical](https://nvidia.github.io/cuda-quantum/latest/preview/logical/index.html)

继续阅读[量子编译器](post.html?slug=quantum_compiler)与[纠错容错编译](post.html?slug=quantum_fault_tolerance)。[返回专题总览](post.html?slug=quantum_architecture)。
