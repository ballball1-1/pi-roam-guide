# Pi Roam 漫游指南 · 第二版 2.1 修订本

**[在线阅读](https://ballball1-1.github.io/pi-roam-guide/)** · [学习地图](https://ballball1-1.github.io/pi-roam-guide/#map) · [架构实验室](https://ballball1-1.github.io/pi-roam-guide/#lab) · [2.1 修订导读](https://ballball1-1.github.io/pi-roam-guide/#resources/revision)

一本独立撰写的中文交互书。讨论从手机发出的一条请求怎样抵达服务、怎样被执行、断线之后怎样查清结果。每一篇都围绕同一座雨量站，最后做出能登记观测和汇总毫米数的插件。

## 阅读

在线阅读请点击上方链接。离线阅读时，下载 [site/index.html](site/index.html) 后用现代浏览器打开。没有服务端、账号、字体下载或前端构建依赖。只有主动打开上游链接、安装实验依赖等操作需要联网。如果附件预览限制脚本，请先保存 HTML，再用浏览器打开它。

| 想解决的问题 | 建议起点 |
| --- | --- |
| 完全没接触过 Pi | 第 1 章拖动断网时间轴，再按第 2 章做本地练习 |
| 怎么证明 Agent 真跑过测试 | 第 3、4、10 章对照相同输入在不同层的证据 |
| 怎样识别重复写入 | 第 6、7、8、11、19 章分别看请求、状态、权限、恢复与业务编号 |
| 远程打不开，怎么查 | 第 14 至 17 章，最后回到第四篇的手机案例 |
| 想自己写插件 | 学习地图设为第 21 章，先补齐标出的先修内容 |

- `#home` 回到目录。`#12` 打开动态任务图一章。`#map/12` 查看读懂它需要的先修章。`#resources/challenges` 定位五组综合练习。`#lab` 进入架构实验室。
- 网页实验不会实际运行 Shell 或连接 Pi。要复跑本机实验，请读 [examples/README.md](examples/README.md)。实验 ZIP 也内嵌在 HTML 中。
- 书签、笔记、阅读位置和练习答案留在浏览器内。更换文件路径、设备或浏览器前，先在「书签与笔记」导出 JSON。导入后用它恢复对应的阅读记录。请勿公开含有个人笔记的进度文件。
- 正文页空白处按 `/` 搜索。阅读时可用左右箭头切章。代码支持复制和折行，随书代码可以单独保存，依赖相邻文件的实验请整包运行。

## 读过第二版，从哪里接着看

首页版本号链接到「修订导读」。也可以在书的地址后追加 `#resources/revision`，直接跳到 12 个重点入口。单文件可以离线使用，浏览器中的操作只改变本地演示和阅读记录。

- 在第 12 章加上东站，让南站第一次读取失败。北、南、东三站分别读 1、2、1 次。日报逐站列出 25、10、1 毫米。再用等待条件实验查看最早到达的回执为什么不足以发布。
- 在第 6 章读六组 TypeScript 记号。讲解用的 77 处随书代码直接显示。另有三个可以按需打开的完整文件。手机上遇到长行时，可以左右滑动，也可选「折行」。
- 在学习地图选第 19 章。第 9 章给出浏览器实验的运行环境。打开「加入可选旁读」后，第 10、11 章提供参数校验及恢复方面的补充。虚线表示选读关系。
- 搜索 `Chord 断线` 可查同一段内的两个词。输入 `“Code Mode”` 可查连续短语。搜索还包含术语表、架构组件和八条架构笔记。按左右方向键切换架构演示步骤，空格播放或暂停。输入框和操作按钮保留自己的键盘操作。
- 2.1 用单独的浏览器存储项。首次打开时，同一存储空间如有 2.0 记录会自动迁入。不同文件路径的浏览器存储可能互不相通，建议先到旧版的「书签与笔记」导出进度，在新版「配套资源 → 阅读数据」导入。2.0 的 1,486 个正文块在 `evidence/edition-2-locations.json` 中各有对应位置，改写过的段落按内容就近匹配。字体、屏幕宽度等会影响具体行的位置。
- 第 12 章的两组实验、第 17 章的六份故障单、自测核对状态和篇末题答案都可以随进度带走。其他章内演示切走后恢复初始状态。导入会替换本版现有记录，确认前可先导出备份。

## 构建和静态托管

使用 Python 3.9 或更高版本。以下命令从本目录运行。第一条只生成阅读页。第二条也生成分发文件，会覆盖上级目录中同名的第二版产物。

```sh
python3 build.py
python3 build.py --package
```

Windows 可用 `py -3` 替代 `python3`。生成的 `site/index.html` 可以直接离线打开。需要静态托管时只取 site 里的文件，令站点根目录包含 index.html。散列路由不依赖服务器重写。无需上传包含实验工作目录的原始工程。若站点有内容安全策略，请注意本书使用内嵌脚本、样式、iframe 的 srcdoc 和浏览器端文件下载。

| 文件 | 用途 |
| --- | --- |
| Pi-Roam-Book-v2.1.html | 双击阅读，包含实验包 |
| Pi-Roam-Book-v2.1.zip | 本工程，含 Markdown、阅读器、示例、引用快照和测试 |
| Pi-Roam-Labs-v2.1.zip | 只包含 examples，便于跟练 |
| Pi-Roam-Site-v2.1.zip | 根目录只含 index.html，适合静态站点 |

## 从源码维护一章

`book.json` 按阅读顺序保存每章编号、篇号、标题、短名和先修编号。依赖只能指向前面的章节。`chapters/NN.md` 第一行须为与清单相同的一级标题。导读在 `ui/reader.js` 的 briefs 数组。阅读器按两位连续编号定位邻章，增删章节时要一并更新卡片、测试与回看锚点。

本书用专用 Markdown 子集。一段占一行，支持二三级标题、行内代码、加粗、HTTPS 链接、表格、数字列表、引用行和围栏代码块。常用指令见下方，行号从 1 计，两端都包含。

```text
[[07|重看两扇窗口]]
@source apps/roam/docs/base.md 10-19 | 折起的上游原文
@code apps/roam/plugins/runner/worker.ts 16-25 | 默认展开的上游片段
@file 01-rain/after/rain.mjs * | 随书完整文件
@flow 过程标题 | 收到~保存输入 | 返回~核对编号
@diagram reconnect | 两个窗口断开再重连
@lab timeline
? 题面
= 解析
```

上游路径从仓库根目录计，`@file` 路径从 examples 计。`book.json` 的 `extraFiles` 列出仅在需要时展开的整份材料。`related` 存可选旁读，`shortLabels` 存窄屏章名。`sectionLinks` 把跨章提示中的关键词映射到唯一的二级或三级标题。遇到代码附近的“第 N 行”，编译器会在最近三个正文块中查找覆盖该行的代码段。

`ui/diagrams.js` 提供正文图解及第 12 章任务图，分别计算宽栏和窄栏的布局。`ui/illustrations.css` 控制图解、长行提示和补充控件。架构实验室的组件和笔记来自 `ui/lab.html` 内的 `architecture-data`，检索和显示共用这份数据。修改章节顺序后，需同时核实旧进度对照表和修订导读中的跳转。

`ui/labs.js` 实现章内实验，`ui/graph.js` 实现阅读依赖图，`ui/lab.html` 是嵌入的架构实验室。`fieldwork.json` 每篇末尾一组场景，题目指定回看章节和唯一匹配二级标题的短语。每个选项带解释，正确项的最后一格是 true。构建时若匹配到两个标题，改用更完整的标题再试。

常规重建使用 `evidence/sources.json`，无需检出上游。新增或更改上游引用时，准备该提交未改动的仓库副本和对应的完整 GitHub Git Trees API 递归 JSON。可用下列命令更新摘录。

```sh
python3 snapshot.py /path/to/pi /path/to/tree.json
python3 build.py
```

脚本核对提交、文件内容标识、行号和上游许可。切换版本时要复查第 2 章的命令、文中数字、演示逻辑和第 15 章的实验文件。上游片段及通道源文件的许可见 [evidence/UPSTREAM-LICENSE.txt](evidence/UPSTREAM-LICENSE.txt)。引用仓库为 [earendil-works/pi](https://github.com/earendil-works/pi/tree/cd9c7cd4bcb93a318d99a7d6e2ccc9cea3aac6c7)，阅读组织参考 [Pi Agent Book](https://dg-ai-notes.pages.dev/)。

## 验证

参见 [VERIFICATION.md](VERIFICATION.md)。安装 examples 的依赖后，在工程根目录设置 `CHROMIUM_BIN` 并运行 `node test.cjs`，即可用独立的离线浏览器上下文检查阅读器。若想测外部的单文件，可在同一终端设置 `BOOK_FILE` 为它的绝对路径。
