# 造物主计划 · Project Genesis

**如果明天的爆发照亮了昨天，谁会最先发现？**

造物主计划是一间离线实验室。你可以逐个发射电子，用散射探测质子，悄悄改写星系的引力定律，还能给两个相互做梦的宇宙制定一套虚构法则。在虚数空间里，你可以追踪一束先于源头到达的光。五位研究者各用自己的方法解释读数。

[下载单文件实验室](https://github.com/mangooding/Project-Genesis/raw/refs/heads/main/index.html) · [虚构法则](src/paradox-model.js) · [微观模型](src/micro-engine.js) · [引力模型](src/engine.js) · [配对复验](src/pairs.js) · [MIT 许可证](LICENSE)

![悖论宇宙中，A 宇宙在第 8 拍收到来自第 16 拍的光](docs/paradox.png)

## 运行

**离线使用**　保存 `index.html`，用现代浏览器打开。如果在 GitHub 上看到源码，可用文件页右上角的下载按钮。无需联网、安装 npm 包或配置模型密钥。

**Windows 一键启动**　双击 `start.cmd`。它会复用或启动本机服务，并在默认浏览器打开实验室。如果缺少 Node.js 或其他程序占用了端口，启动器会打开离线的 `index.html`。

**在 Codex 桌面端预览**　需要 Node.js 18 或更新版本。用启动器或在项目目录执行 `node server.cjs` 后，在内置浏览器打开 [本机实验室](http://127.0.0.1:43127/)。服务仅监听本机回环地址，提供网页和离线脚本。预览时保留服务窗口，用 Ctrl+C 停止。如果端口冲突，可用 `node server.cjs 43128` 并将链接端口改为 43128。

**再次打开**　支持 Service Worker 的浏览器在本机预览首次加载并完成缓存后，即使服务停了，也能用同一浏览器、同一地址打开上次的网页。离线副本只保存程序，刷新会重置实验。若首次使用、清除了站点数据或想更新版本，请启动服务并刷新。也可直接用浏览器打开 `index.html`。

## 底层维度总表

点导航栏的「维度总表」即可按编号进入实验。星系、电子、质子是研究对象，四维投影是观察空间的方法。编号只用于整理这个虚构世界的规则。

| 编号 | 底层维度 | 核心问题 | 当前进度 | 实验入口 |
| --- | --- | --- | --- | --- |
| 01 | 空间 | 事物在哪里？ | 已有模型 | [四维投影](#四维投影) |
| 02 | 时间与因果 | 事件按什么顺序相互影响？ | 已有模型 | [悖论宇宙](#悖论宇宙) |
| 03 | 虚数 | 看不见的相位如何影响读数？ | 已有模型 | [虚数空间](#虚数空间) |
| 04 | 记忆 | 过去留下什么？ | 已有模型 | [记忆维度](#记忆维度) |
| 05 | 可能性 | 哪些未来可以发生？ | 已有模型 | [可能性](#可能性维度) |
| 06 | 关系 | 谁能影响谁？ | 已有模型 | [关系](#关系维度) |
| 07 | 意识 | 世界能否感知自身？ | 待探索 | — |
| 08 | 法则 | 世界能否改写自己的规则？ | 仅支持用户手动改写 | [悖论宇宙](#悖论宇宙) |

## 关系维度

拖动 A0 和 B0，观察图上间距。点「直连两端」，两颗主星之间就只隔一跳。默认第 16 拍从 A0 发射，振幅分给三个邻点，各保留 90%，B0 在第 17 拍收到 0.300。

打开「思想实验」中的「两条路，一片黑暗」。两条等长路径送来的振幅正好相消。把 A2 与 B0 改成同相连接，第 18 拍就会收到 0.405。再试「最早的光走了远路」，两条较短的路径仍然相消，第三条路在第 19 拍送到第一束光。

[关系模型](src/relation-model.js)用最少跳数计算关系距离，用逐拍传播计算实际读数。每颗星按邻点数均分振幅，乘以保留率和连线的正负号。同拍各路相加，允许折返，观测截至第 63 拍。可从事件簿选脉冲、读取发射地的记忆，再将首个非零接收振幅送入虚数空间，记忆只作用一次。

## 可能性维度

在「可能性」里点一次「封闭第 4 路」。默认八条历史同相，只有 A20 能出现。少了一条路，A20 的概率降到 87.5%，原来相互抵消的七个结局反而各有 1/56 的机会。点「推演 1,000 次」对照频率。点一个结局可以看到各路振幅如何首尾相接。

![封闭第四路后，八个未来都能出现](docs/possibility.png)

在这个虚构世界里，起点开始的四拍各有 A、B 两条候选历史。紧接着四拍的八个位置是脉冲可以落下的地方。A20 表示世界 A 的第 20 拍。路径和结局都按 A、B 交替的时间顺序编号。

- 「读取记忆」为每条路径附加 90° × 当地记忆的相位。回到记忆维度改写过去，再回来观察分布。
- 「抽取结局」只抽一次落点，不指定曾走过的路径。「写入」把这个脉冲加入悖论宇宙的事件簿，可以在那里撤销。点「追踪这束光」进入虚数空间，再到四维投影取样。批量推演只做统计。
- [模型](src/possibility-model.js)用八点离散傅里叶变换叠加复振幅。开放路径平分输入概率。相干度 c 将相干结果与均匀分布混合，得到每个结局的概率 `c × |Z|² + (1 − c) / 8`。调整法则会重新计算并清空抽样统计。刷新页面会重置实验。

## 记忆维度

两个世界此刻都没有光，它们收到下一束光时，会亮得一样吗？在「记忆维度」里点「熄灯」，再点「同光探测」。A 和 B 在第 8 拍分别写入 +1 和 −1，每拍保留 96%。第 16 拍照入振幅为 1 的光，响应分别约为 1.72 和 0.28。点「交换历史」，两边的读数也随之交换。

![两个世界的记忆轨迹和同光实验](docs/memory.png)

[记忆法则](src/memory-model.js)给每个世界增加一项隐藏状态 M。每拍先计算 `M(t) = clamp(r × M(t−1) + u(t), −1, 1)`，再把当拍的源振幅乘以 `1 + κ × M(t)`。其中 r 控制记忆保留率，u 是当拍写入的总和，κ 决定记忆的影响力。探测本身不写入记忆。负响应代表相位翻转半圈。

1. 「读取事件簿」把悖论宇宙的事件复制为记忆。脉冲写入 +1，观测写入 −1。点轨迹可以改写某一拍，原事件簿不受影响。
2. 「接入虚数空间」对事件簿中每个源的初始振幅生效，传播途中不重复施加。也可以点「追踪 A 的光」，直接发送这一拍的单位脉冲。再到「四维投影」取样，就能把这段历史变成可旋转的坐标。
3. 试试「思想实验」中的「一束光被过去吞没」。选世界 B，追踪它的光。切到时间闭环，把相移设为 0°、保留率设为 100%。回到记忆维度断开联动，再看同一对时刻如何从无穷多解变成无解。

记忆是虚构的底层规则。它按拍号递增演化，逆因果传播可以把受记忆影响的信号送到更早的时刻。联动默认关闭，独立的虚数空间示例不受影响。页面内切换保留状态，刷新会重置。

## 四维投影

在「双生投影」点「重合 0°」，A 和 B 的影子合成一个点。它们在四维中仍然相距 2。点「旋开 90°」，第四维的差异完整地出现在三维投影里。拖动画面只会移动相机。要改变投影本身，请调节 XW、YW、ZW 三个平面的旋转角度。

![超立方体的两颗标记点、投影间距曲线与第四维反演](docs/projection.png)

点「取虚数空间信号」，把上一跳和当前拍的复振幅组合成四维点。默认信号从 1 变成 0.80i，对应 (1, 0, 0, 0.8)。另一点把最后一项取反。试着在「虚数空间」改写相移，再回来重新取样。把现实想象成高维投影是虚构设定，坐标变换、[切片](src/projection-model.js)和[反演](src/projection-analysis.js)按几何关系计算。

点「三维切片」，沿 w 扫过超立方体、正十六胞体或正二十四胞体。下图金点对应切片正好经过原顶点的位置，点它可以直接跳到那一层。点「查看推导」检查交点算法，或导出这一层的坐标。

顶栏可以切换实验。离开时暂停，切回来保留本页进度，刷新会重置。地址末尾可以加 `#imaginary`、`#paradox`、`#electron`、`#proton` 或 `#gravity` 直达对应实验。默认进入电子双缝。

## 虚数空间

![B 宇宙第 20 拍收到虚振幅，实轴上的投影为零](docs/imaginary.png)

打开「思想实验」选一个故事。横轴是实部，纵轴是虚部。金线是可拖动的探测轴。下方两行分别记录 A 和 B 的读数，实心柱表示有正负的投影，空心圆表示模长。点任一拍可查看推导，或移走源事件做对照。

| 思想实验 | 可以亲手验证的结果 |
| --- | --- |
| 看不见的信号 | 第 20 拍收到 0.80i，实轴读数为零。点「看虚部」，读数变成 0.80。再走一跳，振幅变成 −0.64。 |
| 来自未来的回声 | 第 16 拍的 A 脉冲让第 12 拍的 B 出现信号。移走源事件，检查这段过去如何改变。 |
| 两束光合成黑暗 | 第 24 拍，B 同时收到 −i 和 i。两项相加为零，移走其中一项就能看到另一项。 |
| 没有解的宇宙 | 一次完整往返后，振幅需要满足 z = z + 1。调低保留率可恢复唯一解。 |
| 没有源头的光 | 移除输入后，同一闭环满足 z = z。点「选一个解」，给这对时刻指定复振幅，检查另一端的值。 |

复数运算采用通常的数学定义，跨宇宙传播和逆向时间属于虚构设定。每跳乘以 `k = g(cos φ + i sin φ)`，探测轴读出 `Re(z) cos θ + Im(z) sin θ`。闭环将 A(t) 和 B(t−d) 配对，得到 `(1−k²)A = Sₐ + kSᵦ`。当 k² = 1 时，右侧为零的一对有无穷多解，其余配对若右侧非零则无解。窗口外的信号为零。[传播模型](src/imaginary-model.js)与[测试](test/imaginary-model.test.cjs)可独立运行。

「事件簿」会读取悖论宇宙的有效事件，脉冲注入 1，观测注入 i。可单独追踪或叠加所有事件。思想实验使用独立示例，点「恢复初始」回到事件簿。移走源不会改写原记录。导出 CSV 可检查两个宇宙各 64 拍的振幅、解状态和投影。

## 悖论宇宙

这里的法则和单位都是虚构的。拖动时间线，或者用方向键在第 0 到 63 拍之间移动。实线是改写后的光度，虚线是同一份日程下只保留背景和直接脉冲的对照。点下方读数可追查光的来源。

1. **改变过去。** 点「恢复初始」，第 16 拍的 A 脉冲会在第 8 拍留下 25 点光。关掉「倒置因果」，看哪段历史发生了变化，再看看波普尔怎么解释。
2. **让两个宇宙互相做梦。** 点击一侧星海进行观测。「观测创世」让每次注视都留下一颗恒星。「互为梦境」让恒星诞生和脉冲产生的回声每隔 5 拍往返一次，强度逐次乘以 0.64。
3. **让宇宙记住从未发生的事。** 在「事件簿」抹去一次观测，恒星和回声一起消失。开启「真空记忆」后，原处还留有 9 点余光。点「遗忘」才能彻底清除它。
4. **自造法则。** 打开「编辑」，可以让一次观测提前 4 拍使另一侧变暗，或者让一次脉冲在 12 拍后为两边各造一颗恒星。改写会重算整段历史。「撤销」可以恢复上次改写前的状态。

[研究者](src/paradox-observers.js)只能看到有效事件的日程、截至当前的两组光度。他们看不到法则、已抹去的事件和未来光度。CSV 提供完整 64 拍、事件、开关与各项贡献，供你核对推断。

## 电子双缝

![逐个电子在屏幕上累积成干涉条纹](docs/electron.png)

1. 默认从 2,400 个模拟落点开始。点播放键旁的环形箭头清屏，点几次「发射 1 个」，然后点「+1,000」。对比探测屏上的散点、下方的频率直方图和理论曲线。
2. 点「路径对照」同时保留当前读数和另一组等量样本。试着调节路径可辨度 D，或切到单缝，观察干涉项和衍射包络如何变化。要比较缝宽或相位，可先点「保留对照」。
3. 点击研究者查看推断过程。五种方法只使用已知装置参数、相位和落点估计可见度，无法读取 D。点「导出 CSV」保存当前组及已保留的对照组。

模拟采用远场近似，在 1 m 外的 12 mm 探测屏上归一化。每次调参都用相同种子、相同样本数重采样，配对样本共享随机数。两条路径平衡且标记理想时，取 [Englert 可辨度与可见度不等式](https://doi.org/10.1103/PhysRevLett.77.2154) 的等号情形 `V = √(1 − D²)`。动画中的波纹和装置比例为示意。

## 质子内部与电子散射

![质子组分示意和可回放的散射事件图](docs/proton.png)

1. 分别点「价夸克」「胶子」「海夸克」，查看各组分。图中位置、大小和颜色仅用于辨认组分。[美国能源部的质子简介](https://www.energy.gov/science/doe-explainsprotons)介绍了这些组分的物理含义。
2. 点「单次碰撞」，保持入射能量和散射角不变，切换弹性与非弹性，比较出射电子能量 E′、四动量转移平方的负值 Q²、强子末态不变质量 W 和特征长度 ℏc/√Q²。
3. 从事件图或「事件表」点选一次散射，也可「连续扫描」。导出的 CSV 包含当前参数点和 180 个分层生成的教学样本。样本密度不代表真实截面。

计算采用静止质子靶、忽略电子质量的[散射运动学](https://pdg.lbl.gov/2025/reviews/rpp2025-rev-structure-functions.pdf)。本实验用 Q² ≥ 1 GeV² 且 W ≥ 2 GeV 筛选深度非弹性示例。低于产生新强子阈值的非弹性参数点禁止发射。内部结构和末态轨迹是示意图，单个事件无法定位某颗夸克。

## 星系引力

![公式探索、行星轨迹与研究团队](docs/preview.png)

在顶栏选择「星系引力」。每位研究者有 200 点预算，只能根据仪器读数改选公式、修正参数。

1. 默认从第 12 轮进入「公式探索」。打开「上帝面板」，将幂律改为指数衰减，保留 n、G 和噪声，勾选显示真值后点「改写并运行」。
2. 在「理论演化」中切换公式、指数和系数。点击研究者查看证据，点击行星查看位置半径、速度、加速度。加减按钮调节视野，中央百分比还原缩放。
3. 在「对比结果」查看首次达标、连续确认和花费。想重做实验时可以从第 0 轮开始。顶栏可切换至固定幂律的经典「参数反演」模式。
4. 重启引力实验或切换引力研究模式会清空引力记录。可在「实验日志 → 查看全部」中导出含原始读数、真值和干预时间的 CSV。

## 平行宇宙

![平行宇宙的干预设置、配对结果与误差曲线](docs/parallel.png)

打开「平行宇宙」，选择分叉轮次、后续观测轮数和 B 宇宙的定律。每对 A、B 从同一种子出发，重放分叉点之前及该轮结束时的全部干预。此后 A 保持当时的定律，B 接受新设定。两边都不再重放更晚的干预。复验不会改变主实验。

- 可运行 1、20 或 100 对，种子从 42 依次递增。选择「让 B 与 A 相同」可以做一致性检查。不同策略改变测量次数后，两个宇宙消耗随机数的进度可能分化。
- 达标要求本轮实际测量、公式正确、n 绝对误差 ≤ 0.08 且 G 相对误差 ≤ 6%。连续三轮达标算确认。确认率以全部配对为分母，确认轮数是成功样本的中位数。
- 配对花费取整个窗口内的平均消耗，包含未确认样本。主实验「对比结果」则统计至首次确认或当前轮。预算耗尽后，冻结的估计不会产生新确认。
- 点选研究者即可比较加速度误差。每个样本取半径 0.5、1、2 三处最大相对误差，再跨样本取均值。曲线起点用分叉前的判断对照各自的新真值。「导出明细」保留每个种子、研究者和宇宙的记录。

## 研究者如何猜公式

公式探索给定三个候选族。每点预算购买一组距离为 r、1、1/r 的加速度读数。把公式写成 `ln a = ln G − nX`，就可以分别拟合参数、比较残差。经典模式固定幂律，使用两个互为倒数的距离。重复读数取几何平均，σ 是对数加速度的高斯噪声标准差。

| 候选 | 加速度 | X |
| --- | --- | --- |
| 幂律 | G / rⁿ | ln r |
| 指数衰减 | G exp(−n(r−1)) | r−1 |
| 软化幂律 | G [2/(1+r²)]^(n/2) | ln((1+r²)/2) / 2 |

| 研究者 | 公式探索策略 |
| --- | --- |
| 牛顿 | 全历史对数线性拟合，比较累积误差 |
| 波普尔 | 遇到显著反例后复验，连续同向偏差时重新选模 |
| 贝叶斯 | 用带时间折扣的高斯似然为各候选打分 |
| 工程师 | 只用最近四轮观测，逐轮衰减早期权重 |
| F4SD | 分别检查支持与反证，复验后比较切换收益与成本，保留旧解 |

五个角色均为本地算法。F4SD 使用演示阈值。估计值不受控制面板的真值范围限制。候选集、先验、测量次数和距离都会影响表现，单组结果无法证明某种策略普遍占优。

恒星外的初始圆轨道采用解析解，改变引力后保留位置和速度，以速度 Verlet 法积分。半径低于 0.24 时使用线性中心力近似。绘图忽略行星互引，行星大小和时间经过缩放，实验探针独立采样。

## 开发

修改 `src/` 后，重新生成根目录的单文件网页。使用 Node.js 自带的测试工具即可。

```sh
node --test
node build.cjs
node build.cjs --check
```

微观实验的[模型](src/micro-engine.js)、[研究者](src/micro-analysis.js)、[画面](src/micro-view.js)和[交互](src/micro-ui.js)可以分别修改。引力模型与统计位于 [engine.js](src/engine.js) 和 [pairs.js](src/pairs.js)，轨道计算与绘制位于 [cosmos.js](src/cosmos.js)，界面由 [ui.js](src/ui.js) 和 [parallel-ui.js](src/parallel-ui.js) 管理。

## English

Possibility (`#possibility`) lets eight candidate histories interfere. Close one route to make seven impossible outcomes accessible. Import memory as phase shifts, sample an outcome, then write it as a pulse into the Paradox Universe and trace its effects.

Memory (`#memory`) gives each world a hidden state that decays over time. Swap two histories, probe them with identical light, then let the memories modify complex sources at emission. You can carry the result into a four-dimensional projection or test whether a time loop still has a consistent solution.

In Four-Dimensional Projection (`#projection`), separate two points that cast identical shadows, reconstruct their hidden coordinates from two views, or slice three regular 4D polytopes. Import consecutive complex amplitudes from Imaginary Space to try the same experiment with a signal and its mirror.

In Imaginary Space (`#imaginary`), rotate a detector axis, cancel signals and solve a time loop. Five fictional experiments distinguish a vanishing projection from destructive interference, and a contradictory loop from one with infinitely many solutions.

In the fictional Paradox Universe (`#paradox`), schedule a burst that brightens the past, turn observations into stars and erase their causes while keeping the afterglow. Write a rule of your own, scrub the 64-beat timeline and compare five observers' interpretations against the full history.

Build up a double-slit pattern one electron at a time, compare path marking at equal sample sizes, or explore a schematic proton and replay synthetic electron–proton scattering events. In the gravity lab, change the law without notifying five simulated researchers, then compare their inferences across up to 100 paired universes. The Chinese-language interface runs offline in [index.html](index.html). For a local web preview, run `node server.cjs`. No API keys or external libraries are required.
