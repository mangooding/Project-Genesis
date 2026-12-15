# 造物主计划 · Project Genesis

**宇宙悄悄换了引力定律，谁会最先发现？**

每位研究者带着 200 点预算开始实验。你可以随时改写定律，研究者只能根据仪器读数改选公式、修正参数。还可以从某一轮分出两个宇宙，比较同一组研究者在不同条件下的表现。

[下载单文件实验室](https://github.com/mangooding/Project-Genesis/raw/refs/heads/main/index.html) · [模拟核心](src/engine.js) · [配对复验](src/pairs.js) · [MIT 许可证](LICENSE)

![公式探索、行星轨迹与研究团队](docs/preview.png)

## 运行

**离线使用**　保存 `index.html`，用现代浏览器打开。如果在 GitHub 上看到源码，可用文件页右上角的下载按钮。无需联网、安装 npm 包或配置模型密钥。

**在 Codex 桌面端预览**　安装 Node.js 18 或更新版本后，在项目目录执行 `node server.cjs`。Windows 也可双击 `start.cmd`。在内置浏览器中打开 [本机实验室](http://127.0.0.1:43127/)。该地址只在服务运行期间有效。服务仅监听本机回环地址，只提供构建好的网页。用 Ctrl+C 停止前台服务。如有端口冲突，可用 `node server.cjs 43128` 指定另一端口。

## 第一次实验

1. 默认从第 12 轮进入「公式探索」。打开「上帝面板」，将幂律改为指数衰减，保留 n、G 和噪声，勾选显示真值后点「改写并运行」。
2. 在「理论演化」中切换公式、指数和系数。点击研究者查看证据，点击行星查看位置半径、速度、加速度。加减按钮调节视野，中央百分比还原缩放。
3. 在「对比结果」查看首次达标、连续确认和花费。想重做实验时可以从第 0 轮开始。顶栏可切换至固定幂律的经典「参数反演」模式。
4. 刷新页面、重启或切换模式会清空当前记录。可在「实验日志 → 查看全部」中导出含原始读数、真值和干预时间的 CSV。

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

模型与统计分别位于 [engine.js](src/engine.js) 和 [pairs.js](src/pairs.js)，轨道计算与绘制位于 [cosmos.js](src/cosmos.js)，界面由 [ui.js](src/ui.js) 和 [parallel-ui.js](src/parallel-ui.js) 管理。

## English

Change gravity without notifying five simulated researchers. They infer the law from noisy measurements across three candidate families. Fork the same history into two universes and compare confirmation rates, time, spending and prediction errors over up to 100 paired trials. The Chinese-language interface runs offline in [index.html](index.html). For a local web preview, run `node server.cjs`. No API keys or external libraries are required.
