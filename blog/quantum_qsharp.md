# Q# 量子程序 操作 可逆组合与目标能力

Q# 用专用语言表达量子算法。Python 可以负责启动编译、重复运行和处理结果，量子比特的操作与生命周期则由 Q# 程序描述。

# 1. 从 Bell 程序开始

[bell.qs](../tools/quantum-lab/bell.qs) 是完整程序：

```qsharp
namespace QuantumBlog {
    operation Bell() : (Result, Result) {
        use qs = Qubit[2];
        H(qs[0]);
        CNOT(qs[0], qs[1]);
        let first = MResetZ(qs[0]);
        let second = MResetZ(qs[1]);
        return (first, second);
    }
}
```

`Qubit` 是量子资源句柄，程序通过量子操作访问它。`use` 在作用域内申请资源；H 与 CNOT 准备纠缠态；`Result` 是量子测量的经典结果类型。

`MResetZ` 在 Z 基测量，并把目标复位到 0。返回值保存测量结果，资源以零态结束当前作用域。[MResetZ 的契约](https://learn.microsoft.com/en-us/qsharp/api/qsharp-lang/std.measurement/mresetz)

# 2. 通过 QDK 在本地执行

在 Python 3.12+ 的独立虚拟环境安装配套依赖后，从仓库根目录执行：

```bash
python tools/quantum-lab/qsharp_demo.py --emit-qir /tmp/bell.ll
```

脚本使用 QDK 的 Python 接口：

```python
from pathlib import Path
from qdk import TargetProfile, qsharp

qsharp.init(target_profile=TargetProfile.Base)
qsharp.eval(Path("tools/quantum-lab/bell.qs").read_text())
results = qsharp.run("QuantumBlog.Bell()", shots=100)
program = qsharp.compile("QuantumBlog.Bell()")
```

`eval` 加载和检查 Q# 定义；`run` 重复执行入口表达式；`compile` 产生可按目标契约处理的 QIR 产物。这个例子在本地模拟，不需要提交付费真机作业。

返回值为 `(first, second)` 元组，两项依次对应源码中的第一次和第二次测量。脚本检查每个元组的两项相等，验证 Bell 程序在 Z 基下的理想相关性。

QDK 的包与调用入口见[官方接口说明](https://github.com/microsoft/qdk/wiki/Migrating-from-qsharp-to-qdk)。

# 3. Operation 与 Function

Function 描述经典计算，调用对象为 Function；Operation 可以调用 Function 和 Operation，组织量子操作及混合控制。二者按可调用的操作区分，例如返回经典 `Result` 的测量依然属于 Operation。

```text
主机 Python          加载程序、设置参数、处理结果
Q# Function          程序中的经典计算
Q# Operation         量子操作以及混合控制
目标执行环境          实际实现允许的操作与控制能力
```

主机启动入口后，编译器将其量子操作与受支持的经典控制交给目标执行环境。主机级统计与参数更新则在入口调用之间进行。

# 4. Adjoint 与 Controlled

Adjoint 表示逆操作，Controlled 表示受额外控制比特控制的操作。下面是可逆操作的定义片段：

```qsharp
operation ChangeBasis(q : Qubit) : Unit is Adj + Ctl {
    H(q);
}
```

调用 `Adjoint ChangeBasis(q)` 描述逆变换；调用 `Controlled ChangeBasis([control], q)` 把操作受控化。编译器需要根据操作体和声明构造或检查相应实现。

编译器根据可逆操作体生成 Adjoint：逆序遍历操作，并替换为各自的逆。测量会产生经典分支，清理这类程序时需要处理分支信息；自动 Adjoint 的操作体采用语言支持的可逆结构。

另外，一个孤立子电路允许忽略的整体相位，在受控化之后可能变成可观察的相对相位。Functor 的生成与后续门综合都要保持正确的相位约定。

# 5. 用 within apply 清理辅助比特

下面的 Operation 将工作信息写入辅助比特、使用它，再自动执行计算阶段的逆过程：

```qsharp
operation PhaseThroughWork(data : Qubit) : Unit {
    use work = Qubit();
    within {
        CNOT(data, work);
    } apply {
        Z(work);
    }
}
```

执行次序为 CNOT、Z、CNOT，对应 U、V、U†。辅助比特在结尾回到 0，数据保留 V 产生的相位变化。

在这个例子中，Apply 保留数据位的计算基值，只修改相位，因此第二次 CNOT 能清除工作位。设计更复杂的 Apply 时，同样需要保留 U† 所依赖的输入信息。

# 6. Profile 限定程序能使用的能力

目标 Profile 描述执行能力。Base Profile 采用静态资源及规定的执行与输出结构；中途测量驱动的自适应处理采用后端支持的相应 Profile。编译器按所选能力检查和生成程序。

```text
语言检查成功
→ 按目标能力编译成功
→ 运行时接受产物
→ 设备执行并得到指定质量的结果
```

每一步验证上一层产物与下一层接口的衔接，包括调用签名、资源需求和结果协议。见[量子 IR](post.html?slug=quantum_ir)。

# 7. 作用域与资源管理

Q# 用量子比特作用域管理分配与释放，用操作签名和库契约组织调用。多比特门的参数对应各自的资源，作用域退出时按运行环境要求清理量子比特。

开发时可以借助模拟器查看状态、定位资源清理问题；部署时通过目标支持的门、测量和结果接口执行同一个算法。[Q# 语言概览](https://learn.microsoft.com/en-us/azure/quantum/qsharp-overview)

对比阅读 [Guppy 的所有权与线性类型](post.html?slug=quantum_guppy)。[返回专题总览](post.html?slug=quantum_architecture)。
