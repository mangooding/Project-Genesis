# 造物主计划 · Project Genesis

**如果宇宙突然改变了引力定律，谁会最先发现？**

在同一个虚拟星系里，五位研究者各有 200 点实验预算。你可以在任意两轮之间改写引力定律，研究者只能靠带噪声的读数发现变化。曲线记录每次修正，实验日志记录每次判断付出的代价。

[下载单文件实验室](https://github.com/mangooding/Project-Genesis/raw/refs/heads/main/index.html) · [查看模拟核心](src/engine.js) · [MIT 许可证](LICENSE)

![造物主计划的引力观测场、五种研究策略、理论演化和实验日志](docs/preview.png)

## 第一次实验

1. 下载 `index.html`，用 Chrome、Edge 或其他现代浏览器打开。页面离线运行，无需安装依赖或配置 API 密钥。若在 GitHub 上看到了源码，点文件页右上角的下载按钮。
2. 示例从第 12 轮开始。打开「上帝面板」，选择「逆立方引力」，勾选显示真值，再点「改写并运行」。
3. 观察谁先改变估计，谁愿意花掉额外预算复验。点击研究者可核对每轮探测半径、读数和判断。
4. 打开「对比结果」查看首次达标、连续达标和花费。刷新会重置实验。若需留存，可在「实验日志 → 查看全部」中导出 CSV。

## 五种策略

| 研究者 | 如何处理新证据 |
| --- | --- |
| 牛顿 | 轮换探测距离，用全部历史观测进行对数线性拟合。 |
| 波普尔 | 主动寻找反例，连续两轮出现同向显著偏差后重新拟合。 |
| 贝叶斯 | 分别更新 n 和 ln G 的高斯估计，允许小幅漂移。 |
| 工程师 | 只使用最近四轮观测，让较新的数据获得更高权重。 |
| F4SD | 分开判断支持与反证，冲突时复验，并比较切换收益与成本。 |

五个角色运行本地算法。研究者预先知道公式形式，任务是从数据估计参数。F4SD 采用演示性阈值。各策略的先验、探测距离和重复次数不同，单次排名不能证明某种研究方法普遍更优。

## 测量与复现

真实加速度满足 **a = G / rⁿ**。每点预算购买一对互为倒数的半径上的读数，单轮可重复一至三次，取几何平均。读数的对数带有高斯噪声。单轮估计为 `n = ln(a₁/a₂) / ln(r₂/r₁)` 和 `G = √(a₁a₂)`。

若 n 的绝对误差不超过 0.08 且 G 的相对误差不超过 6%，该轮达标。连续三轮实际测量达标后确认，每次干预重新计数。使用相同种子（默认 42），在相同轮次后设置相同参数，即可重现测量记录。星系画面按圆轨道速度演示，改写后会重新设定轨道速度，研究者另用独立探针取样。

## 开发

使用 Node.js 18 或更新版本，在仓库根目录执行以下命令。无需安装 npm 包。

```sh
node test/engine.test.cjs
node build.cjs
node build.cjs --check
```

修改 `src/` 中的源文件后，运行构建命令更新根目录的 `index.html`。模拟逻辑位于 [engine.js](src/engine.js)，星系绘制位于 [cosmos.js](src/cosmos.js)，交互、曲线和数据导出位于 [ui.js](src/ui.js)。

## English

Change the law of gravity without telling five simulated researchers. Compare how quickly they adapt and what they spend on evidence. Download [index.html](https://github.com/mangooding/Project-Genesis/raw/refs/heads/main/index.html) and open it in a modern browser. The Chinese-language interface runs offline. All five policies are local algorithms with a known model family. No API keys or external assets are required.
