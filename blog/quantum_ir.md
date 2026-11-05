# 量子程序表示 电路 IR OpenQASM QIR 与 HUGR

IR，Intermediate Representation，中间表示，保存分析与变换所依赖的语义。量子程序包含门、资源创建、测量、经典计算、分支、循环和输出协议。编译器在各阶段选择适合的表示，逐步落实这些信息。

# 1. 电路列表与依赖图

Bell 程序可以先表示成顺序指令：

```text
H(q0)
CX(q0, q1)
Measure(q0) → c0
Measure(q1) → c1
```

顺序列表容易构造，但两个操作能否交换，需要分析它们涉及的资源和数学性质。依赖图用边表示必须保留的先后关系；作用于不相交资源的门，在没有额外约束时可能并行。

```mermaid
flowchart TD
    H["H：使用 q0"] --> C["CX：使用 q0 和 q1"]
    C --> M0["测量 q0 → c0"]
    C --> M1["测量 q1 → c1"]
    M0 --> B["使用 c0 的经典分支"]
```

设备共享通道、串扰或显式时间约束还会增加调度依赖。例如，两组门虽然作用于各自的量子比特，仍可能需要轮流使用同一个控制通道。

# 2. OpenQASM 的程序表达

OpenQASM 3.1 规范涵盖量子操作、经典数据与控制流，还包括时间和校准相关结构。下面的程序准备 Bell 态，再根据 q0 的测量结果修正 q1：

```qasm
OPENQASM 3.1;
include "stdgates.inc";

qubit[2] q;
bit[2] c;
h q[0];
cx q[0], q[1];
c[0] = measure q[0];
if (c[0] == 1) {
    x q[1];
}
c[1] = measure q[1];
```

理想情况下 c1 最终为 0，c0 保留随机结果。分支条件由当前执行中的测量产生，IR 保留从测量结果到条件 X 的经典数据依赖。

配套 [qasm_demo.py](../tools/quantum-lab/qasm_demo.py) 使用本地 QDK 模拟这个程序。该接口按 `c[0]、c[1]` 排列字符串，结果为 `00` 或 `10`；脚本检查第二个字符始终为 0。

解析器按版本声明和标准库读取程序，类型与目标检查再验证整数运算、循环、时间操作和动态反馈所需的能力。执行服务实现其中的具体子集。[OpenQASM 3.1](https://openqasm.com/versions/3.1/index.html)、[执行能力](https://openqasm.com/versions/3.1/intro.html)

# 3. QIR 把量子调用嵌入 LLVM 契约

QIR，Quantum Intermediate Representation，在 LLVM 表示的基础上规定量子程序接口。QIS，Quantum Instruction Set，定义量子操作调用；运行时接口处理初始化、资源或结果记录等工作。

先用配套 Q# 程序导出，再通过 LLVM 观察调用结构：

```bash
python tools/quantum-lab/qsharp_demo.py --emit-qir /tmp/bell.ll
opt -passes=verify -S /tmp/bell.ll -o /tmp/bell-readable.ll
```

在该示例的导出器和 LLVM 打印格式下，可看到下面这样的调用片段：

```llvm
call void @__quantum__qis__h__body(ptr null)
call void @__quantum__qis__cx__body(ptr null, ptr inttoptr (i64 1 to ptr))
call void @__quantum__qis__m__body(ptr null, ptr null)
```

这里的静态量子资源 0 编码为空指针形状的句柄，资源 1 用整数到指针的表示。运行时根据 QIS 参数的角色解释资源编号：最后一条调用的第一个参数标识量子比特，第二个标识结果槽。

这些参数采用 QIR 的资源句柄语义，资源 0 是有效编号。调用的名字、签名与版本一起构成后端接口；优化器按该契约解释量子效果和结果写入。

## 3.1 Profile 与模块信息

完整 QIR 产物还需要入口属性、资源需求、结果记录、版本及动态资源管理等信息。Base Profile 与自适应能力 Profile 限定不同的执行要求；QIR 版本和 QIS 签名必须与接收后端一致。

QIR v2 规范使用 opaque pointer。上面的 `opt` 命令将导出器的指针语法规范化为 `ptr`，产物的 QIR 模块版本、QIS 签名和 Profile 仍按导出信息解释。接收工具依据这些信息选择验证与执行规则。[QIR Base Profile](https://github.com/qir-alliance/qir-spec/blob/main/specification/profiles/Base_Profile.md)

验证流程分三层：LLVM Verifier 检查 LLVM 结构，QIR 工具检查 Profile 与调用契约，量子语义验证比较变换前后的操作效果。

# 4. HUGR 的分层与线性值

HUGR 用带类型的端口、边和嵌套关系组织程序。值边表达数据传递，控制流边表达可达路径，层次关系表达子区域，各类关系分别参与类型和结构检查。

对经典可复制值，一个输出可以有多个消费者；量子资源值沿合法的资源流传递，一个门的输出表示原资源经过操作后的状态。

```text
输入资源 q0 → H → q0' ─┐
                       CX → 两个后继资源
输入资源 q1 ──────────┘
```

循环、条件和函数结构保留在较高层，便于结构化优化和管理编译规模。后端按目标能力逐步展开或降低这些区域，同时维护图结构与资源流。[HUGR 结构规范](https://github.com/Quantinuum/hugr/blob/main/specification/hugr.md)

# 5. MLIR 的用途

MLIR 提供多层表示、Dialect、区域、类型、接口和重写基础设施。量子编译器可以定义量子资源和操作，并与经典 `arith`、`scf`、`func` 等表示协作。

下面用伪 IR 展示资源流：

```text
%q0 = quantum.allocate_zero
%q1 = quantum.h %q0
(%q2, %q3) = quantum.cx %q1, %other
%result = quantum.measure %q2
```

稳定句柄形式通过效果接口表达量子操作的影响；值语义形式通过线性资源流约束使用。通用 CSE 和代码移动规则借助这些信息识别可复用的经典计算，以及需要保持先后关系的量子操作。

Catalyst 使用 MLIR/LLVM 组织量子经典工作流的捕获、优化和运行时调用。[Catalyst 架构](https://docs.pennylane.ai/projects/catalyst/en/stable/dev/architecture.html)。MLIR 通用机制见站内[MLIR 教程](post.html?slug=mlir)。

# 6. 表示转换中的语义信息

| 信息 | 在后续阶段的用途 |
|---|---|
| 量子资源身份与生命周期 | 跟踪资源使用、工作区清理与复用 |
| 测量与经典数据依赖 | 安排条件门和结果读取的就绪时间 |
| 受控与相位约定 | 保持子程序受控调用时的相对相位 |
| 目标能力与操作签名 | 匹配设备操作和运行时调用 |
| 逻辑到物理位置及输出映射 | 将设备结果还原为程序输出 |
| 精度、误差与校准上下文 | 分配近似预算并估计实现成本 |

Qiskit 2.6 的 C API Pass Manager 可以声明输入和输出 IR，检查多阶段 Pipeline 的表示衔接；各个 Pass 再通过自己的重写条件与验证维护量子语义。[Qiskit 2.6 多 IR](https://www.ibm.com/quantum/blog/qiskit-2-6-release-summary)

继续阅读[量子编译器](post.html?slug=quantum_compiler)。[返回专题总览](post.html?slug=quantum_architecture)。
