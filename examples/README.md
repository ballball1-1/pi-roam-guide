# Pi Roam 漫游指南 · 2.1 随书实验

解压后请先进入含 `verify.mjs` 的 `examples` 目录。建议先读第 1 章，再用十分钟完成下面的第一组测试。只想看书时，无需安装任何依赖。所有示例均可不用模型账号。

## 先看一次失败

用 Node.js 26.15.1。逐行运行下面三条命令。第一条故意失败，只改一个目录名就能对照修复版。

```sh
node --test 01-rain/before/rain.test.mjs
node --test 01-rain/after/rain.test.mjs 01-rain/after/boundary.test.mjs
node 01-rain/compare.mjs
```

第一条应在 25 毫米上报错，实际为 0.25，期望为 2.5。第二条通过六项测试。第三条比较多个实现，试着解释为何只查 25 会让错误实现通过。保留原样本，另复制一份改动。

## 三种运行方式

**入门组**只用 Node 内置模块，不需要下载依赖。`verify.mjs` 会确认原测试是因为预期中的数值断言而失败。它同时检查 6 张故障卡的数据格式。

```sh
node verify.mjs --basic
```

**本机实验组**需要联网安装一次。先确保 `node --version` 满足 `>=26.15.1`，同时安装了 npm。下面的命令应在刚解压的 examples 中执行。`npm ci` 会重建当前工程的 node_modules，所有实验共用一份依赖。

```sh
npm ci --ignore-scripts --no-audit --no-fund
node verify.mjs --verbose
```

**带 Pi 服务和浏览器的全套演练**另外需要 macOS 或 Linux、可启动的 Chromium 系浏览器、可用的本地回环端口和临时目录。下例使用 macOS 的 Chrome。Linux 将路径换成本机可执行文件的绝对路径。playwright-core 不自带浏览器。

```sh
export CHROMIUM_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
node verify.mjs --pi --verbose
```

各组预期分别完成 9、30、35 条命令，另检查六份演练资料。`--verbose` 会保留子命令输出，省略该选项可只看总览。结果按命令统计，一条命令可能运行多条断言。`--pi` 已包含前两组。不要同时加 `--basic`。

三种方式都在 macOS arm64 上核验。Windows 可先跑入门组。全套中的隔离脚本按 POSIX 路径编写，未在 Windows 或 Linux 上验收。Windows 上阅读 HTML 不依赖这些脚本。

## 按书中问题挑实验

目录号与章号不同。第 2 章的回声站放在 `03-station`，第 18 至 21 章共用一个插件。以下每个路径都相对 examples。对 .mjs 文件运行 `node 路径`，对 .test.mjs 文件运行 `node --test 路径`。

| 章 | 文件或目录 | 重点观察 |
| --- | --- | --- |
| 1、3 | 01-rain/compare.mjs | 同一个例子如何被硬编码骗过 |
| 2 | 03-station/station.mjs | 本机回声站，只报告接收次数。按 Ctrl+C 结束 |
| 4 | 02-loop/demo.mjs | 最后加 ok、invalid、repeat 或 endless，查看工具回执和退出条件 |
| 5 | 04-folders/run.mjs | 两个目录和同一个文件的旧副本覆盖 |
| 6 | 05-admission/send.mjs | 四次提交用三个请求身份 |
| 7 | 06-chord/window.mjs、delta.mjs | 两扇窗口的引用状态，旧值和新快照 |
| 8 | 07-roles/grant.mjs、commit.mjs | 撤权后旧调用与提交时的检查 |
| 9 | 08-process/session.mjs | 用两个页面和两场会话区分进程数量，需要浏览器 |
| 10 | 09-harness/tool.mjs、live.mjs | 先检查 SDK 的真实参数验证，再用浏览器在 Pi 页面触发两条预设测试 |
| 11 | 10-restart/crash.mjs、ledger.mjs | 六种中断组合、外部记账和稳定编号 |
| 12 | 11-dag/stations.mjs、review.mjs | 可加 `--east` 动态增加东站。北、南、东三站分别应读 1、2、1 次，各自的读数为 25、10、1 毫米。另一个程序检查子对话能看见什么 |
| 13 | 12-context/history.mjs | 从历史找回已离开上下文的原句 |
| 14 | 13-reconnect/close.mjs | 提问窗口离场，另一个窄屏窗口收答案，需要浏览器 |
| 15 | 14-window/window.mjs、pair.mjs | 回环 HTTP 流控与两条独立 WebSocket 通道 |
| 16 | 15-env/run.mjs、exits.mjs | 用包内本机 pi-env 运行旧测试和新测试，区分退出码与超时 |
| 17 | 16-incident/cases.json | 由阅读器载入的六个假想故障，可先遮住答案自己判断 |
| 18、19 | 18-install/install.mjs、screen.mjs | 临时 Pi 上安装、重启、移除。第二个脚本用浏览器登记、重送和核对 |
| 18 至 21 | 17-rain-plugin/ | 共享雨量站，含页面、存储、权限、Agent 工具与旧数据升级 |
| 20 | 19-peak/check.mjs | 在临时副本中叠加单次最大值工具，运行新旧工具和撤权测试 |

## 只检查插件

在 examples 已执行过 npm ci 后运行。插件目录使用上级依赖。无需把它安装到个人使用的 Pi 实例中。

```sh
cd 17-rain-plugin
npm run check
npm test
npm run test:page
cd ..
node 18-install/install.mjs
```

`npm run check` 做 TypeScript 和 Pi 插件检查。`npm test` 使用 Pi 的测试工具，涵盖权限、并发、迁移和模型工具。`test:page` 在模拟 DOM 中检查页面。要在真实页面复核，设置上面的 CHROMIUM_BIN 后运行 `node 18-install/screen.mjs`。

## 实验的边界

- 默认使用公开包的 1.11.0 版。书中的上游源码来自提交 `cd9c7cd4bcb93a318d99a7d6e2ccc9cea3aac6c7`。安装参数以第 2 章实测为准。
- 回声站和受控的模型脚本使用练习数据，不能代替真实模型推理。请勿向它们输入真实密钥或工作资料。回声站的本地配置只用于专用练习实例。
- 实机演练使用单独的数据目录、浏览器上下文和临时文件。浏览器需要能够启动独立进程。若运行被强制终止，请只针对这次练习的目录检查残留服务。不要对默认 Pi 数据目录执行清理命令。
- `crash.mjs` 由父程序安排实验子进程以退出码 42 突然停止，随后另开进程恢复。请按上面指示直接运行父程序，不要手工加入内部阶段参数。
- `14-window/fixture` 中的两份通道文件来自固定提交，保留 MIT 许可。remote-protocol.ts 只带实验需要的两项常量。两端都在本机，不需要 Radius 登录。第 16 章的真实 SSH 路线需要你管理的主机，脚本没有连接该主机。
- 本书插件只演练一站、一批、最多一百条整数记录。修改样例前另存一份。生产使用还需要审计、更正流程、数据保留与完整的部署验证。

## 如果运行中断

先看最后一条成功命令及随后失败的文件，回 examples 单独运行它。找不到模块时，检查是否在 examples 安装了完整依赖，包括开发依赖。提示浏览器文件不存在时，检查 CHROMIUM_BIN 指向的是可执行文件。新的终端窗口可能需要重新设置。若结果数量不符，优先核对 Node 版本、锁文件和所在目录。
