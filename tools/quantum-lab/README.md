# 量子计算教程示例

从仓库根目录运行。默认测试只需要 Python 3.10+ 标准库，不访问云服务：

```bash
python3 tools/quantum-lab/check.py
```

`bell.py` 检查 Bell 概率、干涉与测量反馈；`compiler.py` 检查相邻门消除、近邻路由与最终位置映射；`qec.py` 用两个校验比特验证三数据比特重复码的 X 错误恢复，并保留 Z 错误反例。

`model.py` 维护理想纯态，基态位序为 `|q[n-1] ... q[0]>`，最多支持 10 个比特。它不是脉冲、噪声或真实设备模拟器。优化器只处理相邻 H/X/Z/CX 抵消与 RZ 合并；路由器只接受双向链上的 H/X/Z/RZ/CX。所有基输入均按相同复相位约定比较，不能逐列忽略不同相位后宣称整体算符等价。

## SDK 示例

使用 Python 3.12+ 的独立环境：

```bash
python3.12 -m venv /tmp/quantum-tutorial-env
/tmp/quantum-tutorial-env/bin/python -m pip install -r tools/quantum-lab/requirements.txt
/tmp/quantum-tutorial-env/bin/python tools/quantum-lab/check.py --sdks
```

固定版本见 `requirements.txt`：Qiskit、QDK、Guppy、Cirq 与 PennyLane。它们用于本地模拟或编译，不需要 API Key。SDK 示例分别运行在独立子进程中，避免全局编译上下文互相干扰。

| 文件 | 验证的内容 |
|---|---|
| `qiskit_demo.py` | 理想 Bell 采样、目标门集、链式连接与布局感知算符比较 |
| `cirq_demo.py` | 指定测量列顺序下的 Bell 样本 |
| `pennylane_demo.py` | 解析期望值与本例参数位移梯度 |
| `qsharp_demo.py` / `bell.qs` | Bell、Adjoint、Controlled、within/apply 与 Base Profile QIR 导出 |
| `guppy_demo.py` | 合法资源使用通过检查并生成 HUGR 包 |
| `guppy_invalid.py` | 重复返回同一不可复制资源必须报 Copy violation |
| `qasm_demo.py` / `feedforward.qasm` | OpenQASM 3.1 测量反馈；此接口字符串按 c[0]、c[1] 排列 |

Guppy 的负例是预期失败，不是待修复脚本；测试检查具体资源诊断，依赖缺失或普通崩溃不能冒充成功。Q# 的导出保留当前 QDK 的 QIR 版本与操作签名；LLVM 对指针文本的规范化不会升级 QIR 契约。若 PATH 中有 `opt`，测试额外进行 LLVM 结构验证，但这不是完整的 QIR Profile 检查。

## CUDA-Q 示例

CUDA-Q 不属于上述依赖集合，需要单独匹配的 Python/C++ 工具链。安装后执行：

```bash
python tools/quantum-lab/check.py --cudaq
```

它选择 `qpp-cpu`，并要求 `nvq++` 构建 C++ 示例，不会自动切换到收费 QPU。此次本地验证覆盖标准库及上表 SDK；CUDA-Q 工具链未安装，Python/C++ 示例尚未在本机执行。GPU 模拟、远程 QPU、真实控制和容错设备执行也不属于这些检查的覆盖范围。
