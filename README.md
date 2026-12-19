# 日拱 · 学生打卡系统

> 日拱一卒，功不唐捐。

课程项目「用大模型 vibe coding 做一个自己感兴趣的软件」。当前已完成**真实后端（Express + SQLite）**、**登录 / 注册**、**主页面**、**我的**、**背单词模块**（多词本 + 自定义词本 + 间隔复习）、**运动打卡模块**（华为 / Apple 健康同步 + 微信运动截图）和**阅读模块**（在线阅读计时 + 读书记录 + AI 伴读），并支持**同一局域网内多台设备共享使用**。

> 协作者先看 [HANDOVER.md](HANDOVER.md)：里面有环境要求、启动方式、环境变量、数据重置、模块分工、测试清单、Git 上传和交接检查表。

## 快速开始

> 环境要求：**Node.js 24+**、pnpm。后端使用 Node 24 内置的 `node:sqlite`，不需要另外安装 MySQL / PostgreSQL，也不需要原生编译依赖。

### 开发模式（前后端一起启动）

```bash
pnpm install
pnpm dev
```

- 后端：<http://localhost:3000>
- 前端：<http://localhost:5173>（Vite 会把 `/api` 代理到后端）
- 手机连同一个 Wi-Fi，打开终端里打印的 5173 局域网地址也可以。
- 想分开调试：一个终端 `pnpm dev:server`，另一个终端 `pnpm dev:web`。

### 局域网共享（推荐演示 / 交作业时用）

```bash
pnpm install
pnpm start
```

- `pnpm start` 会先构建前端，再启动 Express；**页面和 API 都从 3000 端口提供**。
- 终端会打印类似：

```text
日拱后端已启动
本机访问:   http://localhost:3000
局域网访问: http://192.168.x.x:3000  (WLAN)
```

- 手机和电脑连同一个 Wi-Fi / 路由器，手机浏览器打开**局域网访问**那一行。
- 演示账号：**小拱 / 123456**，登录页有「一键体验」按钮；也可以注册自己的账号。
- 手机访问的是**电脑的 IP**，不是 `localhost`（手机上的 `localhost` 是手机自己）。

### Windows 上提示 `pnpm` 找不到？

如果 PowerShell 提示 `pnpm : 无法将“pnpm”项识别为...`，说明 Node / pnpm 没有加到 PATH。项目根目录有一个 `start.cmd`，双击它，或在项目目录运行：

```powershell
.\start.cmd
```

它会用 PATH 里的 Node 24 直接构建并启动，不依赖 pnpm 在 PATH 里。需要 Node 24 已经在 PATH；也可以把 Node.js 24 加到 PATH 后继续用 `pnpm start`。如果本机的 Node 在一个固定路径、不方便加 PATH，可以自己建一个**不提交**的 `start.local.cmd` 指向它（仓库里只保留通用的 `start.cmd`）。

### 局域网打不开怎么办

1. 确认手机和电脑连的是同一个 Wi-Fi / 路由器，不要用手机流量。
2. 用终端里标了 **WLAN / 以太网 / Ethernet** 的地址；不要用 `vEthernet (WSL)`、VMware、VPN 的地址。
3. **Windows 防火墙**：第一次启动时如果弹出「是否允许 Node.js 访问网络」，勾选「专用网络」和「公用网络」并允许。没弹的话，到「Windows Defender 防火墙 → 允许应用通过防火墙」里给 Node.js 勾上对应网络；或者用管理员 PowerShell 临时放行 3000 端口：
   ```powershell
   New-NetFirewallRule -DisplayName "Rigong 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Any
   ```
   校园网通常被 Windows 识别为「公用网络」，所以这里用 `-Profile Any`；只在演示时临时放行，演示完可以删掉这条规则。
4. 校园网 / 公共 Wi-Fi 经常开启 **AP 隔离**，设备之间不能互访。这时用电脑开热点（或手机热点 + 电脑连热点），手机再访问电脑的局域网 IP；或者把项目部署到云服务器。
5. 先用手机浏览器打开 `http://<电脑IP>:3000/api/health`，能看到 `{"ok":true...}` 说明网络通了，再打开首页。
6. 端口被占用时换一个端口（PowerShell）：
   ```powershell
   $env:PORT=3001; pnpm start
   ```
   开发模式下 Vite 的 `/api` 代理也会跟着 `PORT` 走。

> 说明：这是**局域网演示版本**，没有 HTTPS，不要把 3000 端口直接暴露到公网。公网部署需要 HTTPS、反向代理、限流、更严格的密码策略和备份方案。

### 依赖安装说明

> 依赖安装若失败，可把 store 指到项目外：
> `pnpm install --store-dir ../.pnpm-store --cache-dir ../.pnpm-cache`
>
> `pnpm-workspace.yaml` 里的 `shamefullyHoist: true` 是为了避免 pnpm 严格依赖布局下 Vite 解析不到传递依赖，**不要删**。

## 页面预览

| 登录页 | 主页面 | 我的 |
| --- | --- | --- |
| ![登录页](docs/screenshots/login.png) | ![主页面](docs/screenshots/home.png) | ![我的](docs/screenshots/profile.png) |

### 背单词模块

| 词本页 | 今日新词 | 答题 |
| --- | --- | --- |
| ![词本页](docs/screenshots/vocab-books.png) | ![今日新词](docs/screenshots/vocab-preview.png) | ![答题](docs/screenshots/vocab-quiz.png) |

| 结果 | 自定义词本 | 答错后 |
| --- | --- | --- |
| ![结果](docs/screenshots/vocab-result.png) | ![自定义词本](docs/screenshots/vocab-custom-book.png) | ![答错后](docs/screenshots/vocab-wrong-result.png) |

### 运动打卡模块

| 其他设备 · 微信截图 | 上传并识别 | 华为设备 |
| --- | --- | --- |
| ![运动打卡](docs/screenshots/steps-form.png) | ![上传并识别](docs/screenshots/steps-wechat.png) | ![华为设备](docs/screenshots/steps-huawei.png) |

| iPhone · Apple 健康 | 打卡成功 | 未达标 |
| --- | --- | --- |
| ![iPhone](docs/screenshots/steps-apple.png) | ![打卡成功](docs/screenshots/steps-result.png) | ![未达标](docs/screenshots/steps-fail.png) |

### 阅读模块

| 在线阅读计时 | 读书记录 + AI 伴读 |
| --- | --- |
| ![在线阅读计时](docs/screenshots/reading-online.png) | ![读书记录与 AI 伴读](docs/screenshots/reading-ai.png) |

## 当前已实现

- **真实后端**：Express 5 + Node 24 内置 `node:sqlite`，数据文件在 `server/data/rigong.db`
  - 注册 / 登录 / 退出、30 天会话 token、scrypt 密码哈希
  - 今日任务、连续打卡、累计打卡次数、小组排行
  - 背单词学习进度、自定义词本
  - 运动打卡记录（来源、步数、目标、凭证、是否达标）
  - 阅读记录（书名、作者、笔记、时长、来源）与阅读打卡
  - 同一 Wi-Fi 下手机 / 电脑访问同一个地址，所有设备共享同一份数据
- **登录 / 注册**：昵称 + 密码，服务端校验、错误提示、加载态、演示账号一键登录
- **主页面**：问候语与日期、连续打卡英雄卡（今日进度环 + 本周七天）、今日任务列表、小组排行、底部导航
- **背单词模块**
  - 4 个内置词本：四级核心、六级核心、考研核心、高考核心，各 20 词
  - 自定义词本：名称 + 描述 + 批量粘贴「单词 释义」，支持空格 / 逗号 / Tab 分隔，自动去重，可删除
  - 今日新词预览 → 四选一答题 → 结果页；正确率 ≥ 80% 才算打卡通过
  - 间隔复习：答对后按 1 → 2 → 4 → 7 → 15 → 30 天拉长间隔；答错留在当天，可立即「再练错词」
  - 打卡通过后更新今日任务、连续打卡天数和累计打卡次数；每个习惯每天只计一次
  - 学习进度按单词小写存储，同一个词在不同词本间共享进度
- **运动打卡模块**
  - 设备检测：华为 / 荣耀 / HarmonyOS → 默认「华为运动健康」；iPhone / iPad → 默认「Apple 健康」；其他 → 默认「微信运动截图」；可手动切换
  - 华为 / Apple 走「授权并同步」流程；微信运动走「上传截图」流程（支持图片预览、重新上传、识别步数）
  - 步数默认 **8000**，可直接输入或 ±100 / ±1000 调整；≥ 目标才算打卡通过
  - 未达标会展示还差多少步，可「返回修改」；通过后更新今日任务、连续打卡天数和累计次数
  - 每次提交记录步数、来源、凭证、是否达标；**是否达标由服务器按 `steps >= target` 判定**
  - 网页无法直接读取系统健康数据，华为 / Apple 同步与截图识别为模拟值；真实接入需要原生 App / HealthKit / HMS SDK 或后端视觉模型
- **阅读模块**
  - 在线阅读：网址可配置，默认 Project Gutenberg 公版书；点「打开」在新标签页阅读并开始计时；目标 20 分钟，切到别的标签页也按真实时间继续
  - 手动记录：输入书名 / 作者 / 读书笔记，直接打卡；同一天可以记录多本书
  - 阅读记录：保存书名、作者、笔记、时长、来源，按时间倒序显示最近 5 条
  - AI 伴读：支持 DeepSeek / OpenAI / 通义千问 / Kimi / 智谱 GLM / 自定义 OpenAI 兼容接口；用户自行选择接口并填写 API Key
  - AI Key 只保存在浏览器 sessionStorage，不写入数据库；请求经本机后端代理，避免浏览器 CORS
  - 在线阅读必须满 20 分钟（服务器按阅读习惯目标校验）；手动记录必须填书名
- **我的**：个人信息、三项统计、服务器存储说明、退出登录
- **占位页**：打卡记录 / 小组排行入口，避免演示时出现死链
- **设计系统**：Button、Input、Card 风格、Avatar、ProgressRing、BottomNav，B / C 直接复用

## 分工与协作

| 成员 | 负责内容 |
| --- | --- |
| A | 项目框架、统一接口 `CheckinModule`、页面 UI、真实后端、阅读模块、局域网部署与总测试 |
| B | 背单词模块：词本 / 数据集、间隔复习算法、自定义词本、模块自测 |
| C | 运动打卡模块：设备检测、华为 / Apple / 微信三种来源、步数判定、模块自测 |

协作方式：

- A 先定好 `src/modules/types.ts` 的模块接口、`src/modules/registry.ts` 的注册表和公共 UI 规范。
- B / C 在各自模块目录内实现，只通过统一接口接入，**不改平台路由和首页**；页面里的数据读写统一走 `src/lib/api.ts`。
- 阅读模块是 A 在平台上的新模块，复用 `CheckinModule`、`Page` 和真实后端；B / C 的模块不需要改平台代码。
- 最后 A 负责集成：登录、三个模块的打卡、连续天数、排行榜、局域网多设备访问一起做总测试。
- 答辩时可以强调：**先约定接口，再并行开发，最后用真实后端和局域网设备做端到端验证**。

## 背单词模块怎么工作

### 1. 词本与进度

- 内置词本在 `src/modules/vocab/data.ts`，每个词包含 `word / phonetic / meaning`。
- 自定义词本按用户存在服务器 `custom_books` 表。
- 学习进度存在服务器 `vocab_states` 表，结构是：

```ts
interface WordProgress {
  level: number        // 复习等级
  nextReview: string   // 下次复习日期 YYYY-MM-DD
  lastReviewed: string
  wrongCount: number
}

interface VocabState {
  selectedBookId: string | null
  records: Record<string, WordProgress> // key = 单词小写
}
```

### 2. 间隔复习算法

新词第一次答对后进入 1 级，之后每答对一次升一级，间隔拉长；答错降级并留在当天。

| 复习等级 | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- |
| 下次复习间隔 | 1 天 | 2 天 | 4 天 | 7 天 | 15 天 | 30 天 |

- 每次最多取 10 个新词，加上所有到期复习词组成学习队列。
- 答错的词 `nextReview` 设为当天，所以会留在队列里，可以马上重练。
- 每日目标 10 个新词；完成一次达标即打卡，之后还可以继续加练，但每个习惯每天只计一次。

### 3. 出题与判定

- 每题从**全部词本**里取 3 个不同释义作为干扰项，和正确释义一起打乱。
- 正确率 ≥ 80% 即通过；通过后调用 `completeHabit` 更新打卡与连续天数。
- 未通过时展示错词，并提供「再练错词」；错词重练全对后同样可以打卡。

## 运动打卡模块怎么工作

### 1. 设备检测与默认来源

`src/modules/steps/device.ts` 读取 `navigator.userAgent`：

| 设备 | 默认来源 |
| --- | --- |
| 华为 / 荣耀 / HarmonyOS | 华为运动健康 |
| iPhone / iPad | Apple 健康 |
| 其他 | 微信运动截图 |

页面顶部会显示「检测到：xxx · 当前来源：xxx」，用户也可以点三个来源卡片手动切换。

### 2. 三种来源

- **华为运动健康**：点「授权并同步」，演示模式返回 8,432 步；真实接入需要原生 Android App + HMS Health Kit 授权。
- **Apple 健康**：点「授权并同步」，演示模式返回 9,120 步；真实接入需要原生 iOS App + HealthKit 授权。
- **微信运动截图**：上传图片（8MB 以内），预览后点「识别步数」，演示模式返回 9,865 步；真实识别需要后端视觉模型 / OCR。

### 3. 步数与打卡判定

- 初始步数默认 **8000**，输入框可直接改，也可以 ±100 / ±1000 调整；「恢复默认」回到 8000。
- 步数 ≥ 目标（8000）才通过；未通过时结果页显示还差多少步，可「返回修改」。
- 通过后调用 `completeHabit`，更新今日任务、连续打卡天数和累计次数；每个习惯每天只计一次。
- 每次提交都会写入服务器 `steps_records` 表，字段：`date / steps / target / source / evidence / passed / createdAt`。

> 说明：这是 Web 课程项目，浏览器不能直接读 HealthKit 或华为运动健康；为了演示完整流程，华为 / Apple 同步和截图识别用固定模拟值，界面上有明确标注。**后端已经真实保存步数记录和打卡状态**；答辩时可以说：**知道正确接法，但在课程项目的 Web 形态下选择模拟，保留真实接入的接口位置。**

## 阅读模块怎么工作

### 1. 在线阅读计时

- 页面里的「在线阅读网址」可以改，默认是 Project Gutenberg（公版书）；点「打开」会在新标签页打开，同时开始计时。
- 目标 20 分钟；计时按真实时间（`Date.now()`）计算，切到别的标签页也会继续。计时状态按用户存在 `localStorage` 的 `rigong:reading:timer:<userId>`，刷新或短暂关闭后可以接着计时；页面关闭超过 30 分钟会暂停，避免把离线时间算进去。
- 满 20 分钟后「完成阅读打卡」按钮才可用；服务器还会再校验一次 `minutes >= 阅读习惯目标`。
- 打卡成功后写入 `reading_records`（来源 `online`），同时把阅读习惯标记为今日完成。

### 2. 手动记录在读的书

- 输入书名（必填）、作者（可选）和读书笔记（可选），点「打卡这本书」。
- 手动记录不要求计时；服务器只要求书名不为空。来源记为 `book`。
- 同一天可以记录多本书；阅读习惯每天只计一次，但阅读记录可以多条。

### 3. AI 伴读

- 支持 DeepSeek / OpenAI / 通义千问 / Kimi / 智谱 GLM，以及自定义 OpenAI 兼容接口（`/chat/completions`）。
- 用户先选接口，再填自己的 API Key；页面会保存接口地址和模型，但**不保存密钥到数据库**。
- 浏览器把 `baseUrl / model / apiKey / bookTitle / messages` 发到本机后端 `POST /api/reading/ai/chat`，后端拼上阅读助手的 system prompt，再转发给第三方接口。
- 后端会校验 URL 协议、密钥、模型和消息；只保留最近 12 条对话，单条消息最多 4000 字，超时 60 秒；上游错误信息里的密钥会被替换成 `***`。
- 前端把 API Key 存在 `sessionStorage`（关闭标签页 / 退出登录清除），接口地址和模型存在 `localStorage`。

> 说明：AI 对话只保存在当前页面内存里，刷新后会清空；阅读记录会保存在服务器。需要保留对话历史的话，可以把 messages 存到数据库，但当前为了控制课程项目复杂度没有做。

> 说明：没有把有版权风险的影子图书馆地址写死；默认使用 Project Gutenberg 公版书，用户可以在页面里换成自己有权访问的站点。计时和打卡不依赖具体站点。

## 真实后端怎么工作

### 1. 技术选型

- **Express 5**：轻量、容易讲清楚路由和中间件。
- **Node 24 内置 `node:sqlite`**：单文件数据库，不需要安装数据库服务，适合课程项目局域网演示；数据文件可以直接复制备份。
- **scrypt + salt**：密码不存明文；登录后用随机 token 作为 Bearer 凭证，30 天过期。
- 前端和 API **同源**：生产模式由 Express 同时托管 `dist/` 和 `/api`，避免跨域和额外配置；开发模式由 Vite 代理 `/api`。

### 2. 数据库表

| 表 | 用途 |
| --- | --- |
| `users` | 用户、密码哈希 / salt、头像颜色、连续天数、累计次数、最近打卡日期 |
| `sessions` | 登录会话 token、用户、创建时间、过期时间 |
| `habits` | 每个用户的三个习惯、目标、已完成日期 JSON |
| `vocab_states` | 每个用户的背单词状态（选中词本 + 单词进度 JSON） |
| `custom_books` | 用户自定义词本和单词 JSON |
| `steps_records` | 每次运动打卡提交记录 |
| `reading_records` | 阅读记录：书名、作者、笔记、时长、来源（online / book） |

启动时 `server/seed.mjs` 会播种演示账号「小拱 / 123456」、三个默认习惯，以及排行榜里的四位同学（林小满 / 陈一诺 / 周予安 / 宋知夏）。演示账号的连续天数从 12 开始，最近打卡日期是昨天，所以第一次打卡会变成 13 天。

想重置演示数据：停止服务，删除 `server/data/rigong.db`（以及旁边的 `-wal` / `-shm` 文件），再启动；会自动重新播种。

### 3. API 一览

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/health` | 健康检查，局域网连通性排查用 |
| `POST` | `/api/auth/register` | 注册，创建三个默认习惯和背单词状态 |
| `POST` | `/api/auth/login` | 登录，返回 token + 用户 |
| `POST` | `/api/auth/logout` | 删除当前会话 |
| `GET` | `/api/auth/me` | 当前用户 |
| `GET` | `/api/habits` | 今日任务列表 |
| `POST` | `/api/habits/:habitId/complete` | 完成某个习惯的今日打卡 |
| `GET` | `/api/leaderboard` | 按连续天数排序的排行榜 |
| `GET` | `/api/vocab` | 背单词状态 + 自定义词本 |
| `PUT` | `/api/vocab/state` | 保存背单词状态 |
| `POST` | `/api/vocab/books` | 新建自定义词本并选中 |
| `DELETE` | `/api/vocab/books/:bookId` | 删除自定义词本 |
| `GET` | `/api/steps/records` | 运动打卡记录 |
| `POST` | `/api/steps/records` | 新增一次运动打卡记录 |
| `GET` | `/api/reading/records` | 当前用户的阅读记录（最多 50 条，按时间倒序） |
| `POST` | `/api/reading/checkin` | 阅读打卡：保存阅读记录并完成阅读习惯；在线阅读需满目标分钟 |
| `POST` | `/api/reading/ai/chat` | AI 伴读代理：校验用户、接口地址、模型、消息和密钥后转发 |

### 4. 认证与打卡规则

- 密码用 `crypto.scryptSync(password, salt, 64)` 计算，验证时用 `timingSafeEqual` 比较。
- 登录成功生成 32 字节随机 token，存在 `sessions` 表；前端把 token 存在 `localStorage` 的 `rigong:token`，之后请求带 `Authorization: Bearer <token>`。
- 打卡接口会校验习惯是否属于当前用户；同一习惯同一天重复提交是幂等的。
- **连续天数**：当天第一次完成任意一个习惯时 +1（如果上次打卡是昨天就接着涨，否则从 1 开始）；同一天再完成其他习惯只增加累计次数，不重复加连续天数。
- **累计打卡次数**：按习惯完成次数计，不是按天计。
- **运动记录**：`passed` 由服务器按 `steps >= target` 计算，不信任客户端传值。
- **阅读打卡**：在线阅读需要 `minutes >= 阅读习惯目标`（默认 20）；手动记录需要书名。两种方式都会写入 `reading_records` 并完成阅读习惯；同一习惯同一天重复提交不会重复增加连续天数 / 累计次数，但可以继续追加阅读记录。
- **AI 代理**：需要登录；API Key 只在请求体里传给本机后端，后端不落库、不打印；上游错误里的密钥会脱敏。密钥安全依赖浏览器 sessionStorage + 局域网 HTTP，生产环境需要 HTTPS 和服务端密钥管理。

### 5. 局域网访问原理

- 后端监听 `0.0.0.0`（所有网卡），所以同一局域网内的设备可以通过电脑的 WLAN / 以太网 IP 访问。
- 生产模式：手机访问 `http://<电脑IP>:3000`，页面和 API 都来自同一个 Express 服务。
- 开发模式：Vite 监听 `0.0.0.0:5173`，把 `/api` 代理到电脑上的 `127.0.0.1:3000`；手机访问 5173 时，API 请求由电脑上的 Vite 转发。
- 数据在服务器的 SQLite 里，所以手机和电脑看到的是同一份数据；换设备登录同一账号也能看到进度。

## 目录结构

```text
README.md        项目介绍 / 答辩材料
HANDOVER.md      协作者上手与交接说明
src/
  components/     设计系统组件（A 维护）
  context/        AuthContext（启动时向服务器确认登录态）
  lib/            类型、日期、token 存储、API 客户端（api.ts）
  modules/
    types.ts      CheckinModule 接口
    registry.ts   模块注册表
    meta.ts       模块图标 / 文案
    index.ts      注册模块（入口）
    vocab/
      data.ts        4 个内置词本
      types.ts       单词 / 词本 / 进度类型
      srs.ts         间隔复习算法、出题、判分
      api.ts         词本 / 进度接口 + 纯计算函数
      VocabPage.tsx  词本页 + 学习流程编排
      components/    新词预览 / 答题 / 结果 / 新建词本弹窗
      index.ts       注册 vocab 模块
    steps/
      device.ts      设备检测（华为 / iPhone / 其他）
      logic.ts       步数判定
      types.ts       来源与记录类型
      api.ts         打卡记录接口
      StepsPage.tsx  运动打卡页
      components/    结果卡
      index.ts       注册 steps 模块
    reading/
      ai.ts          AI 接口预设、默认阅读网址
      api.ts         阅读记录 / 打卡 / AI 聊天客户端
      types.ts       阅读记录、AI 消息类型
      useReadingTimer.ts  阅读计时与 localStorage 断点续计
      ReadingPage.tsx 阅读页（在线阅读 / 读一本书）
      components/    ReadingTimer / BookCheckin / AiChat / ReadingHistory
      index.ts       注册 reading 模块
  pages/          LoginPage / HomePage / ProfilePage / 模块路由页
  App.tsx         路由与登录守卫

server/
  index.mjs       Express 路由、静态文件、局域网启动日志
  db.mjs          SQLite 连接、建表
  security.mjs    scrypt 密码、会话 token、鉴权中间件
  seed.mjs        演示账号 / 排行榜同学 / 默认习惯
  date.mjs        日期工具
  util.mjs        头像 / 词本颜色、安全 JSON 解析
  data/           运行时 SQLite 数据库（.gitignore）

scripts/
  dev.mjs         同时启动后端和 Vite
  start.mjs       构建前端并启动生产服务

start.cmd         Windows 一键启动（Node 需在 PATH）
start.local.cmd   本机 Node 启动（可选，.gitignore，不提交）
```

## 模块接入约定（B / C 看这里）

`src/modules/types.ts` 定义了统一接口：

```ts
interface CheckinModule {
  type: string
  name: string
  description: string
  prepare?(ctx: CheckinContext): Promise<unknown>
  validate(ctx: CheckinContext, evidence: unknown): Promise<CheckinResult>
  /** 简单模块使用 */
  TaskCard?: ComponentType<{ ctx: CheckinContext }>
  ResultCard?: ComponentType<{ result: CheckinResult }>
  /** 完整模块使用，平台路由优先渲染它 */
  Page?: ComponentType
}
```

- **B（背单词）**：已实现 `vocab` 模块，完整页面在 `src/modules/vocab/`
- **C（运动打卡）**：已实现 `steps` 模块，完整页面在 `src/modules/steps/`
- **A（平台 / 阅读）**：已实现 `reading` 模块，完整页面在 `src/modules/reading/`；它复用 `CheckinModule`、`Page` 和真实后端，是平台自带模块。
- 平台只负责调度：读 `habit.type` → 找模块 → 渲染 `Page`（或 `TaskCard`）→ 调 `validate` → 存结果。**模块负责人不需要改平台代码。**
- 新模块在 `src/modules/index.ts` 里注册后，`/module/:type` 会自动分发。

## 数据说明

当前数据在服务器的 SQLite 数据库 `server/data/rigong.db`；浏览器还保存登录 token、阅读计时状态、当前在读的书、在线阅读网址和 AI 接口配置。

| 数据 | 位置 |
| --- | --- |
| 用户、密码哈希、连续天数 | `users` 表 |
| 登录会话 | `sessions` 表 |
| 今日任务 | `habits` 表 |
| 背单词进度 | `vocab_states` 表 |
| 自定义词本 | `custom_books` 表 |
| 运动打卡记录 | `steps_records` 表 |
| 阅读记录 | `reading_records` 表 |

浏览器本地数据：

| 数据 | 位置 |
| --- | --- |
| 登录 token | `localStorage` 的 `rigong:token` |
| 今日阅读计时 | `localStorage` 的 `rigong:reading:timer:<userId>` |
| 当前在读的书 | `localStorage` 的 `rigong:reading:book:<userId>` |
| 在线阅读网址 | `localStorage` 的 `rigong:reading:url` |
| AI 接口 / 模型（不含密钥） | `localStorage` 的 `rigong:reading:ai` |
| AI Key | `sessionStorage` 的 `rigong:reading:aiKey`（退出登录 / 关闭标签页清除） |

> 从旧版 localStorage 演示模式升级时，浏览器里原来的 `rigong:users`、`rigong:habits:*`、`rigong:vocab:*`、`rigong:steps:*` 不会自动迁移到服务器；重新登录后是干净的演示数据。需要保留旧数据的话，可以在浏览器控制台导出后手动导入，课程演示一般不涉及。

## 设计取舍（答辩用）

- **为什么用 SQLite**：课程项目、单机局域网演示、零额外服务；数据文件可直接备份。生产环境可以换 PostgreSQL / MySQL，但当前规模没必要。
- **为什么背单词算法放在前端**：词库和 SRS 算法都在 `src/modules/vocab/srs.ts`，后端只存状态，便于 B 独立开发和自测。代价是客户端可以篡改进度；后续可以把 `applyAnswer` 下沉到服务端。
- **为什么健康数据还是模拟**：Web 无法直接读 HealthKit / HMS Health Kit；正确路径是原生壳或快捷指令 + 后端。当前保留了 `source`、`evidence` 和同步 / 识别函数的位置，后面换实现即可。
- **为什么没有 HTTPS**：当前目标是同一 Wi-Fi 下演示；公网部署需要 HTTPS、反向代理、限流、CORS/CSRF 策略、密码强度和备份。
- **为什么排行榜是全局 Top 20**：课程项目人数少，直接按连续天数排序最直观；后续可以加小组 / 班级维度。
- **为什么 AI 走本机后端代理**：浏览器直接调第三方 API 会遇到 CORS，密钥也会出现在跨域请求里；当前由 Express 代理，前端只把密钥发给本机后端，后端不落库、不打印。代价是局域网 HTTP 下仍可能被同网段抓包，生产环境需要 HTTPS 和服务端密钥管理。
- **为什么阅读计时是客户端自报**：网页无法可靠证明用户真的在读书；当前由客户端计时、服务器校验 `minutes >= target`，适合课程项目。生产环境需要更严格的反作弊（例如服务端会话、嵌入阅读页、抽查）。
- **为什么阅读网址可配置**：没有把有版权风险的影子图书馆地址写死；默认使用 Project Gutenberg 公版书，用户可以在页面里换成自己有权访问的站点。计时和打卡不依赖具体站点。

## 下一步

1. 真实接入：iOS HealthKit / Android HMS Health Kit（原生壳或快捷指令）、微信截图 OCR / 视觉模型
2. 打卡记录页与完整排行榜页（`steps_records` / `reading_records` 已存数据）
3. 背单词：更多词库 / 导入、例句与发音、错词本、复习提醒
4. 公网部署：HTTPS、域名、数据备份、用户隐私与权限
5. 阅读：AI 对话历史持久化、阅读统计 / 连续阅读天数、计时反作弊、流式回复、更多模型预设
