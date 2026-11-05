# Guppy 线性类型 所有权与混合程序

Guppy 使用 Python 风格语法编写静态编译的量子经典混合程序。`@guppy` 标出的函数进入类型、资源检查与编译流程，装饰器之外的 Python 负责组织工具调用。

# 1. 创建与编译一个 Bell 程序

以下代码采用 Guppy 1.2 接口，运行环境需要 Python 3.12+：

```python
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
```

`qubit()` 申请零态资源，h 与 cx 对它们执行操作，measure 消耗这里的量子资源并产生测量结果对象，`read()` 获取可用于经典计算的布尔值。完整文件为 [guppy_demo.py](../tools/quantum-lab/guppy_demo.py)。

```bash
python tools/quantum-lab/guppy_demo.py
```

`check()` 检查类型和资源使用；`compile()` 构建 HUGR 程序包。生成包与在真实设备上执行是不同步骤，后者还需要匹配的编译、运行时和目标能力。

# 2. Measurement 与 bool

Guppy 1.2 的 `measure` 返回 `Measurement`，表示经典测量结果。调用它的 `read()` 方法获得 bool，供条件、返回值和后续经典计算使用。

```text
measure(q)
   ↓ 消耗此处的量子资源
Measurement
   ↓ read() 表达对结果的需求
bool
```

测量请求和结果读取分开后，后端可以根据数据依赖安排执行：先发起测量，在 `read()` 的消费者就绪前完成读出和结果传递。[测量接口](https://docs.quantinuum.com/guppy/language_guide/measurement.html)

# 3. 线性类型拒绝资源复制

Guppy 的 qubit 是不可随意复制或丢弃的类型。下面的函数试图把同一份资源返回两次，应当在编译检查时被拒绝：

```python
from guppylang import guppy
from guppylang.std.builtins import owned
from guppylang.std.quantum import qubit

@guppy
def duplicate(q: qubit @ owned) -> tuple[qubit, qubit]:
    return q, q

duplicate.check()
```

[guppy_invalid.py](../tools/quantum-lab/guppy_invalid.py) 保留了这个资源误用示例。检查器会报告 Copy violation，测试通过该诊断验证线性资源规则。

这个诊断来自类型系统：函数试图为同一份不可复制资源建立两个返回值。Guppy 在执行之前就能定位到重复使用的位置。

# 4. 所有权转移与借用

`qubit @ owned` 表示函数取得所有权，允许它按契约消耗资源；普通 qubit 参数在相应接口中可作为借用资源使用，函数完成后调用方继续持有它。

例如 h、cx 借用资源，调用后原变量仍然可用；measure 取得所有权并消耗资源，后续程序通过返回的 Measurement 继续。库函数签名给出这份所有权约定。

| 操作 | 对资源的要求 | 调用后需要理解的状态 |
|---|---|---|
| 借用执行门 | 暂时访问量子资源 | 原所有者继续持有资源，量子态已改变 |
| 拥有型参数 | 转移所有权 | 后续使用由接收方或返回的新值承接 |
| 消耗式测量 | 结束此接口中的量子资源使用 | 获得可读取的经典测量结果 |
| 保留资源的投影测量接口 | 按其借用契约访问 | 资源仍可用，但状态已受测量影响 |

线性类型还会影响容器、循环和分支。分支汇合时，编译器检查各条路径的资源状态；循环回边则需要满足下一轮迭代的资源要求。[所有权与线性类型](https://docs.quantinuum.com/guppy/language_guide/ownership.html)

# 5. 主机 Python 与编译区域

Guppy 会静态分析函数定义，要求它属于支持的语言子集并具有可处理的类型与控制流。普通 Python 的反射、任意对象行为、主机 I/O 和设备实时执行有不同边界。

装饰器之外的 Python 负责构造程序包和调用工具；装饰器之内的分支可以进入编译后的混合程序。测量结果参与条件时，编译器记录从测量到分支的经典依赖，在设备执行时选择路径。

编译器读取被装饰函数的源码进行分析，源文件因此也是诊断的重要输入。把示例保存为文件，可以让诊断指向具体行列和资源使用位置。

# 6. 从函数到 HUGR

HUGR 是带类型的分层程序图，不只是一个门列表。节点表示操作，端口与边连接类型化的值，嵌套区域可以表示函数、控制流或其他结构。

```mermaid
flowchart TD
    P["Python 风格函数定义"] --> T["静态类型与资源检查"]
    T --> H["HUGR<br/>类型化数据流与控制结构"]
    H --> O["目标相关优化与降低"]
    O --> R["匹配的执行后端"]
```

经典可复制值可以被多个消费者使用；量子资源值的连线则需要满足相应类型约束。图重写若生成两个消费者共享同一份不可复制资源，就可能破坏原程序的保证。

后端根据目标操作集、资源能力和运行时接口，继续降低 HUGR 中的操作和控制结构。[HUGR 结构与语义](https://github.com/Quantinuum/hugr/blob/main/specification/hugr.md)

继续阅读[量子程序表示](post.html?slug=quantum_ir)，或对比 [Q#](post.html?slug=quantum_qsharp)。[返回专题总览](post.html?slug=quantum_architecture)。
