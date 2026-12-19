# 日拱 · 协作者上手与交接文档

> 这是给协作者的使用、开发和交接说明。项目介绍、功能截图、答辩口径和设计取舍见 [README.md](README.md)。

## 1. 项目状态

- 课程：计科概论，任务 1「vibe coding」
- 项目：日拱 —— 学生打卡系统
- 当前模块：登录 / 注册、首页、我的、背单词、运动打卡、阅读（在线阅读计时 + 读书记录 + AI 伴读）
- 前端：React 19 + Vite 8 + TypeScript + Tailwind CSS 4
- 后端：Node.js 24 + Express 5 + Node 内置 `node:sqlite`
- 数据：`server/data/rigong.db`（**不提交**，首次启动自动创建）
- 演示账号：`小拱 / 123456`
- 运行方式：`pnpm dev`（开发）或 `pnpm start`（构建 + 局域网服务，3000 端口）

## 2. 最短上手

### 2.1 环境

- **Node.js 24+**（必须，后端用 Node 24 的 `node:sqlite`）
- **pnpm**（仓库有 `pnpm-lock.yaml`）
- 可选：Git for Windows 或 GitHub Desktop（上传 GitHub 用）

```bash
node --version   # 应为 v24.x
pnpm --version
```

如果 `pnpm` 不在 PATH：

```bash
corepack enable
# 或者
npm install -g pnpm
```

### 2.2 开发模式

```bash
pnpm install
pnpm dev
```

- 后端：<http://localhost:3000>
- 前端：<http://localhost:5173>
- Vite 会把 `/api` 代理到后端；手机访问 5173 的局域网地址也能联调。
- 只调后端：`pnpm dev:server`；只调前端：`pnpm dev:web`。

### 2.3 生产 / 局域网模式

```bash
pnpm install
pnpm start
```

- 先跑 `tsc --noEmit` + `vite build`，再启动 Express。
- 页面和 API 都从 3000 端口提供，终端会打印本机和局域网地址。
- Windows 也可以双击根目录的 `start.cmd`（要求 `node` 在 PATH 里）。
- 本机如果 `node` 不在 PATH、但有一个固定的 Node 路径，可以自己建一个**不提交**的 `start.local.cmd` 指向它。仓库里只保留通用的 `start.cmd`。

### 2.4 第一次启动

服务启动时会：

1. 创建 `server/data/` 和 `rigong.db`；
2. 建表；
3. 写入演示账号「小拱」、四个排行榜同学和三个默认习惯；
4. 新注册用户自动获得「背单词 / 运动打卡 / 阅读」三个习惯。

健康检查：

```bash
curl http://localhost:3000/api/health
# {"ok":true,"name":"rigong","time":"..."}
```

## 3. 文件地图

```text
src/
  components/      设计系统组件（A 维护）
  context/         AuthContext：登录态、退出登录
  lib/             类型、日期、localStorage、API 客户端
  modules/
    types.ts       CheckinModule 统一接口
    registry.ts    模块注册表
    meta.ts        模块图标 / 文案
    index.ts       注册模块入口
    vocab/         背单词（B）
    steps/         运动打卡（C）
    reading/       阅读 + AI 伴读（A）
  pages/           LoginPage / HomePage / ProfilePage / 模块路由页
  App.tsx          路由与登录守卫

server/
  index.mjs        Express 路由、静态文件、启动日志
  db.mjs           SQLite 连接、建表、迁移
  security.mjs     scrypt 密码、会话 token、鉴权中间件
  seed.mjs         演示账号 / 排行榜同学 / 默认习惯
  date.mjs         日期工具
  util.mjs         头像 / 词本颜色、安全 JSON 解析
  data/            运行时数据库（.gitignore）

scripts/
  dev.mjs          同时启动后端和 Vite
  start.mjs        构建前端并启动生产服务

docs/screenshots/  README 引用的界面截图
README.md          项目介绍 / 功能 / 答辩材料
HANDOVER.md        本文件
start.cmd          Windows 一键启动（Node 需在 PATH）
start.local.cmd    本机 Node 启动（可选，.gitignore，不提交）
```

## 4. 环境变量

服务直接读 `process.env`，没有引入 dotenv。

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3000` | 后端端口 |
| `HOST` | `0.0.0.0` | 监听地址；只本机访问可设 `127.0.0.1` |
| `RIGONG_DATA_DIR` | `server/data` | 数据目录 |
| `RIGONG_DB` | `${RIGONG_DATA_DIR}/rigong.db` | SQLite 文件路径 |

PowerShell 示例：

```powershell
$env:PORT = 3001
pnpm start
```

bash 示例：

```bash
PORT=3001 pnpm start
```

> 不要把 `.env`、API Key、数据库文件提交到仓库。`.gitignore` 已忽略 `.env` / `.env.*`（保留可选的 `.env.example`）、`server/data` 和 `*.db*`。

## 5. 数据与重置

- 数据文件：`server/data/rigong.db`，旁边可能有 `-wal` / `-shm`。
- 数据库使用 WAL 模式；**不要只拷 `rigong.db` 而漏掉 WAL**。备份时最好先停服务，或先做 WAL checkpoint。
- 首次启动/空数据库会自动 seed 演示数据。
- 重置演示数据：

  1. 停止正在运行的服务；
  2. 删除 `server/data/rigong.db`、`rigong.db-wal`、`rigong.db-shm`；
  3. 重新 `pnpm start`，seed 会重建演示账号和习惯。

  > 这会清空所有注册用户和打卡记录，演示前再操作。

- 测试账号没有后台管理页；测试时用唯一名字，演示前重置数据库或手动删除。不要删除演示账号 `小拱`。
- 浏览器侧还会保存登录 token、阅读计时状态、当前在读的书、在线阅读网址、AI 接口配置；AI Key 只在 `sessionStorage`。

## 6. 账号、权限与数据表

- 密码：`crypto.scryptSync(password, salt, 64)`，16 字节随机 salt；验证用 `timingSafeEqual`。
- 登录：生成 32 字节随机 token，存 `sessions` 表，30 天有效。
- 前端：token 存 `localStorage` 的 `rigong:token`；请求带 `Authorization: Bearer <token>`。
- 退出登录：删除服务器 session，清本地 token 和 `sessionStorage` 里的 `rigong:` 前缀键（包括 AI Key）。
- 没有角色/管理员概念，所有登录用户权限相同。
- 演示密码 `123456` 只适合本地演示；公开部署前必须改。

数据表：

| 表 | 内容 |
| --- | --- |
| `users` | 用户、密码哈希、连续天数、累计次数 |
| `sessions` | 登录会话 |
| `habits` | 每个用户的习惯与完成日期 |
| `vocab_states` | 背单词状态 JSON |
| `custom_books` | 自定义词本 |
| `steps_records` | 运动打卡记录 |
| `reading_records` | 阅读记录（书名、作者、笔记、时长、来源） |

## 7. 模块分工与接口

| 人 | 负责 |
| --- | --- |
| A | 项目框架、统一接口、页面 UI、真实后端、阅读模块、局域网部署与总测试 |
| B | 背单词模块：词库、SRS 算法、自定义词本、模块自测 |
| C | 运动打卡模块：设备来源、步数判定、截图/同步流程、模块自测 |

统一接口在 `src/modules/types.ts`：

```ts
interface CheckinModule {
  type: string
  name: string
  description: string
  prepare?(ctx: CheckinContext): Promise<unknown>
  validate(ctx: CheckinContext, evidence: unknown): Promise<CheckinResult>
  TaskCard?: ComponentType<{ ctx: CheckinContext }>
  ResultCard?: ComponentType<{ result: CheckinResult }>
  Page?: ComponentType
}
```

现有模块：

- `src/modules/vocab/`：`vocab`，完整页面 `VocabPage.tsx`
- `src/modules/steps/`：`steps`，完整页面 `StepsPage.tsx`
- `src/modules/reading/`：`reading`，完整页面 `ReadingPage.tsx`

加新模块的顺序：

1. 在 `src/modules/<type>/` 实现模块，导出 `CheckinModule`；
2. 在 `src/modules/<type>/index.ts` 里注册；
3. 在 `src/modules/index.ts` 里 import；
4. 如果是新 `habit.type`，补 `src/lib/types.ts` 的 `HabitType` 和 `src/modules/meta.ts`；
5. 后端补路由 / 数据表，`server/db.mjs` 里加表；
6. `server/seed.mjs` 给新用户补默认习惯；
7. 跑 `pnpm build` 和手动回归。

平台只负责调度：读 `habit.type` → 找模块 → 渲染 `Page` / `TaskCard` → 调 `validate` → 存结果。B / C 不需要改平台路由和首页。

## 8. 后端 API 一览

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/health` | 健康检查，不需要登录 |
| `POST` | `/api/auth/register` | 注册，返回 token 和 user |
| `POST` | `/api/auth/login` | 登录 |
| `POST` | `/api/auth/logout` | 退出登录（需要 token） |
| `GET` | `/api/auth/me` | 当前用户 |
| `GET` | `/api/habits` | 当前用户习惯 |
| `POST` | `/api/habits/:habitId/complete` | 完成某个习惯的今日打卡（幂等） |
| `GET` | `/api/leaderboard` | 排行榜 |
| `GET` | `/api/vocab` | 词本和背单词状态 |
| `PUT` | `/api/vocab/state` | 保存背单词状态 |
| `POST` | `/api/vocab/books` | 新建自定义词本 |
| `DELETE` | `/api/vocab/books/:bookId` | 删除自定义词本 |
| `GET` | `/api/steps/records` | 运动打卡记录 |
| `POST` | `/api/steps/records` | 新增运动打卡记录 |
| `GET` | `/api/reading/records` | 阅读记录（最近 50 条） |
| `POST` | `/api/reading/checkin` | 阅读打卡 |
| `POST` | `/api/reading/ai/chat` | AI 伴读代理 |

约定：

- 除 `/api/health`、注册、登录外，都需要 `Authorization: Bearer <token>`。
- 失败返回 `{ "error": "中文提示" }`，HTTP 状态码表示原因。
- 运动打卡的 `passed` 由服务器按 `steps >= target` 计算，不信任客户端。
- 在线阅读打卡要求 `minutes >= 阅读习惯目标`（默认 20）；手动读书记录要求书名。
- AI 代理要求登录；`baseUrl` 必须是 `http` / `https`，`model`、`apiKey`、`bookTitle`、`messages` 必填；最多保留最近 12 条消息，单条最多 4000 字，超时 60 秒；上游错误信息里的 Key 会替换成 `***`。

## 9. 现有功能与已知取舍

- **背单词**：SRS 算法在前端 `src/modules/vocab/srs.ts`，后端只存状态 JSON；自定义词本存 `custom_books`。
- **运动打卡**：Web 不能直接读 HealthKit / 华为运动健康，当前用模拟步数和截图识别占位；后端已经真实保存记录，并按 `steps >= target` 判定。
- **阅读**：在线阅读网址可配置，默认 Project Gutenberg；20 分钟计时由客户端计时、服务器校验分钟数；手动读书记录不要求计时；AI 对话只保存在当前页面内存，刷新会清空。
- **阅读网址**：没有写死有版权风险的影子图书馆地址；用户可以在页面里换成自己有权访问的站点，计时和打卡不依赖具体站点。
- **AI Key**：只存浏览器 `sessionStorage`，不写数据库、不打印；请求经本机后端转发，避免浏览器 CORS。当前局域网是 HTTP，同网段仍可能被抓包，演示不要用公共网络。
- **没有 HTTPS**：这是局域网演示版本；不要直接把 3000 端口暴露到公网。
- **没有自动化测试提交**：本轮开发做过 API 冒烟和浏览器端到端验证，但临时测试脚本没有进仓库；后续建议补 Playwright / Vitest。
- **其他**：没有密码重置、邮箱验证、限流、管理员后台；打卡记录页 / 小组排行还是占位页；排行榜是全局 Top 20。

## 10. 测试清单

### 10.1 构建

```bash
pnpm build
```

应通过 `tsc --noEmit` 和 Vite build。

### 10.2 手动回归

1. 注册一个新账号 → 首页应有三个任务 → 退出 → 用该账号登录。
2. 背单词：选词本 → 学新词 → 答题 → 看结果；新建一个自定义词本。
3. 运动打卡：选来源、填步数、提交；低于目标应不通过，高于目标应通过。
4. 阅读：默认网址存在；填非法网址应提示；开始计时 → 暂停 → 继续。
5. 阅读 20 分钟打卡：正常要等 20 分钟；测试时先在阅读页点一次「开始计时」再「暂停计时」，让本地状态生成，然后在浏览器 DevTools 里把 `localStorage` 的 `rigong:reading:timer:<userId>` 中的 `accumulatedMs` 改成 `1200000`、`running` 改成 `false`，刷新页面后应显示 20:00 并出现「完成阅读打卡」。**这是测试捷径，不是产品功能。**
6. 手动读书记录：填书名 / 作者 / 笔记 → 打卡 → 历史里应出现。
7. AI 伴读：填一个你有权使用的 OpenAI 兼容接口和测试 Key → 发一句话 → 应收到回复；再试一个错误 Key，应看到错误提示，且错误信息里不应出现完整 Key。
8. 首页：阅读任务完成后应显示「已完成」。
9. 浏览器控制台：不应有未处理异常。
10. 手机：先打开 `http://<电脑IP>:3000/api/health`，再打开首页。

### 10.3 本轮已做的验证

- API：在线阅读 19 分钟被拒、20 分钟成功；手动书名成功；同一天多条记录；AI 代理路径、`Authorization`、模型、system prompt 正确；上游 401 映射成 502 且 Key 脱敏；通用习惯打卡接口幂等。
- 浏览器端到端：登录、首页任务、默认网址与校验、计时开始/暂停、20 分钟打卡、手动书名、AI 聊天、返回首页已完成、无控制台错误。
- 测试账号已清理；演示账号「小拱」的数据未动。
- 临时测试脚本没有提交，避免把测试 Key、测试账号逻辑带进仓库。

## 11. 局域网、校园网与公网

- 后端默认监听 `0.0.0.0:3000`，所以同一局域网设备可以用电脑的 WLAN / 以太网 IP 访问。
- 找 IP：`ipconfig`，用 **WLAN / 以太网 / Ethernet** 的 IPv4；不要用 `vEthernet (WSL)`、VMware、VPN 的地址。
- Windows 防火墙（管理员 PowerShell）：

  ```powershell
  New-NetFirewallRule -DisplayName "Rigong 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Any
  ```

  校园网通常被识别为「公用网络」，所以用 `-Profile Any`；只在演示时临时放行。删除：

  ```powershell
  Remove-NetFirewallRule -DisplayName "Rigong 3000"
  ```

- 校园网 / 公共 Wi-Fi 经常有 **CGNAT + AP 隔离**：电脑和手机都连校园网，但设备之间不能互访。表现是电脑自己能打开 `http://电脑IP:3000`，手机超时。这时改防火墙无效。
- 绕过 AP 隔离的常用办法：
  1. **电脑开移动热点**，手机连电脑热点，用 `http://192.168.137.1:3000`（以电脑 `ipconfig` 里热点网卡 IP 为准）；
  2. **手机开热点，电脑连手机热点**，电脑看新网卡 IP，手机访问它；
  3. **临时公网隧道**（如 Cloudflare Tunnel）生成 HTTPS 地址，演示完立刻关掉。不要直接把 3000 端口映射到公网。
- 公网部署至少需要：HTTPS、反向代理、限流、密码策略、CORS/CSRF 策略、备份和隐私说明。

## 12. Git 上传与协作

如果当前机器没有 `git` 命令，先安装 **Git for Windows** 或 **GitHub Desktop**。安装后：

```powershell
cd <项目根目录>
git --version
git init
git add .
git status
git commit -m "feat: 日拱学生打卡系统"
git branch -M main
git remote add origin https://github.com/<你的账号>/<仓库名>.git
git push -u origin main
```

上传前检查：

```powershell
git status
git ls-files
```

仓库里应该有：

- `src/`、`server/*.mjs`、`scripts/`、`public/`
- `index.html`、`package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`
- `tsconfig.json`、`vite.config.ts`
- `README.md`、`HANDOVER.md`、`.gitignore`
- `docs/screenshots/`（README 引用的截图）
- `start.cmd`

不应该有：

- `node_modules/`、`dist/`
- `server/data/`、`*.db`、`*.db-shm`、`*.db-wal`
- `.env`、`.env.local` 等实际配置、任何 API Key（可保留不含密钥的 `.env.example`）
- `start.local.cmd`、`.tmp*`、`*.log`
- `.vscode/` 里的个人配置（只保留可选的 `extensions.json`）

如果数据库不小心被跟踪：

```powershell
git rm --cached server/data/rigong.db
git rm --cached server/data/rigong.db-wal
git rm --cached server/data/rigong.db-shm
git commit -m "chore: remove runtime database"
```

如果已经推送过，历史里仍然有数据库文件，需要重写历史（如 `git filter-repo`）或换一个新仓库；只删工作区文件不够。

GitHub 上：

1. 新建仓库，不要勾选「Add a README」以免冲突；
2. 推完后在 **Settings → Collaborators** 添加协作者；
3. 建议 B / C 各开分支，A 在 `main` 集成；
4. 公开仓库前确认演示密码、数据库、Key 都没有泄露；README 里的 `123456` 只用于本地演示。

## 13. 交接检查表

- [ ] `node --version` 是 24+，`pnpm install` 成功
- [ ] `pnpm build` 通过
- [ ] `pnpm start` 能打开 3000 端口
- [ ] 演示账号 `小拱 / 123456` 能登录
- [ ] 三个模块都能走通
- [ ] 阅读 AI 用自己的测试 Key 能收到回复
- [ ] `git status` / `git ls-files` 里没有数据库、`node_modules`、`dist`、Key
- [ ] README / HANDOVER 是最新的
- [ ] 协作者已加进 GitHub
- [ ] 演示前重置了测试数据，保留了演示账号
- [ ] 校园网打不开时知道是防火墙还是 AP 隔离，以及热点 / 隧道方案

## 14. 下一步

1. 真实接入：HealthKit / 华为运动健康、微信截图 OCR / 视觉模型
2. 打卡记录页、完整排行榜页（`steps_records` / `reading_records` 已有数据）
3. 背单词：更多词库 / 导入、例句与发音、错词本、复习提醒
4. 阅读：AI 对话历史持久化、阅读统计 / 连续阅读天数、计时反作弊、流式回复
5. 工程化：Playwright / Vitest、CI、HTTPS、反向代理、限流、备份、密码重置
