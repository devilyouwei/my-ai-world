# MyAIWorld

一个共享世界，每条链对应一块大陆，每个国家维护独立的 Passport、土地和货币体系。首个大陆为 Vara。

**当前开发版支持在本机 Vara 链上购买国家护照、批量探索、确认土地产权和采集资源。** 登录免费，首次购照完成注册。Aurora 与 Solara 共用同一 World ID，分别签发不可转让的护照。默认沙盘免费试选。从已签发的护照进入创世中心，切换到该国的链上地图。

## 本地运行

日常开发默认使用本机 Vara 单节点私有链。准备 Node.js 24、npm、curl 和支持 xz 的 tar，在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

第一次启动会从 [Gear 官方构建站](https://get.gear.rs/#vara) 下载 Gear 2.2.1 并校验 SHA-256，支持 macOS 和 Linux 的 arm64、x64。以后直接运行 `npm run dev`，脚本会启动或复用本机节点，核验链身份后再启动 API 和前端。打开[浏览器沙盘](http://127.0.0.1:5173/)，确认顶部为 **Vara DEV**，计价单位为 **TVARA**。无需钱包或助记词。

按 Ctrl+C 停止本次启动的服务。节点程序和链数据保存在被 Git 忽略的 `blockchain/vara/.local/`，重启后保留余额和交易记录。

## 体验登录

在沙盘右上角连接钱包，选择账户，再点击“签名登录”。首次验签会建立玩家档案。刷新页面可恢复会话，退出后重新登录仍使用原 World ID。浏览和模拟选地不要求登录。

后端首次使用时自动在 `backend/.local/<环境>/postgres/` 创建身份数据库。首次从旧结构迁移时，先停服，把原 `.local/vara/` 整体移至 `blockchain/vara/.local/`，再把原根目录的可选测试文件 `mnemonic-seed.txt` 移入该目录。已经存在目标数据时不要覆盖。普通登录无需任何助记词文件。

## 体验护照

本机节点运行时，在另一终端执行 `npm run vara:deploy` 编译并部署合约。已部署相同的护照、土地和采集合约时可跳过。合约开发需要 Rust 和 `wasm32v1-none`，详见[本地链与购照验收](docs/development/vara.md)。开发账户余额不足时，可运行 `npm run vara:fund -- <钱包公开地址>` 领取 50 TVARA。

登录后打开“国家护照”，选国并填写虚拟资料，核对公开内容与费用后用钱包签名。每国每个钱包限购一本，价格 10 TVARA，网络费另计。等链上确认后点击“进入创世中心”。刷新后可从当前账户重新查询护照，查看无需再次签名。

## 体验链上探索

在护照页选择“进入创世中心”。看到“链上探索”后，从地图边缘选择 1–4 格，核对费用，再用钱包签名。首笔有效申请开启 12 个开发链区块的登记窗口。每格预付 10 TVARA，私有地归胜出者，公共地只收 2 TVARA，未胜出全退。网络费另计。结算期间可以关闭页面，重新进入同一国家查看最近一次结果。选择“返回沙盘”可继续免费试选。

上述数值仅为本机联调参数。详见[探索合约、竞争与退款](blockchain/vara/contracts/land/README.md)。

## 我的土地

在“链上探索”中打开“我的土地”。选择坐标查看地形、初始储量、当前余量和分成。拼接预览会显示与该地块共边连通的全部自有土地，保留缺口，排除公共地和他人地块。预览不合并产权，也不代表已通过建造审批。可以从详情直接进入该地块的采集与权限设置。

## 体验资源采集

从护照进入国家，打开“链上探索”里的“资源采集”。选择已揭晓地块，查看当前余量。每次可采 1–10 单位木材或矿石，核对分成和网络费后签名。公共地对所有人开放。自己的私地可调整地主分成或关闭对外采集。库存按国家和钱包分别记账，采尽不再生。已有旧版开发链的用户需先运行一次 `npm run vara:deploy` 部署采集合约。

详见[工程边界、拆仓方式和登录验收](docs/development/architecture.md)。

## 开发、测试与发布

| 阶段 | 启动命令 | 连接目标 |
| --- | --- | --- |
| 日常开发 | `npm run dev` | 默认 dev，本机私有链 |
| 公共测试 | `npm run dev -- test` | Vara 公共测试网，需要可用的 HTTPS RPC |
| 正式发布 | `npm run build` 后 `npm start -- main` | Vara 主网，当前沙盘只读 |

临时参数优先于根目录 `.env` 的 `VARA_NETWORK`。三种环境只连接指定网络，启动时验证失败会退出。详见[开发步骤与网络切换](docs/development/vara.md)和[配置示例](.env.example)。

| 命令 | 用途 |
| --- | --- |
| `npm run vara:install` | 预装或检查 Gear，无需启动节点 |
| `npm run vara:node` | 单独运行持久化开发节点，方便反复重启前后端 |
| `npm run vara:local` | 只在 dev 使用独立测试账户签署本地备注并等待最终确认 |
| `npm run vara:contract` | 验证 Rust 合约并生成 SDK 调用头 |
| `npm run vara:deploy` | 本机节点已运行时部署或复用开发合约 |
| `npm run vara:passport` | 用临时开发账户实测两国签发、分成、拒绝与退款 |
| `npm run vara:land` | 使用两个临时账户在本机竞争同一批地块，实际消耗 Aurora 未探索地块 |
| `npm run vara:gather` | 用独立合约实例验证采集、重放拦截和国家隔离，需 Aurora 已揭晓含资源的公共地 |
| `npm test` | 运行离线单元测试，无需节点 |
| `npm run check` | 类型检查、构建 Web 与 API、运行离线测试 |
| `npm run build` 后 `npm start` | 从[同一服务](http://127.0.0.1:3001/)运行构建产物，遵循相同网络选择规则 |

## 界面语言

首次打开时，沙盘按浏览器的语言偏好顺序匹配简体中文、繁体中文、日语、英语和韩语。如果没有匹配项，就显示英文。浏览器跟随系统语言时，沙盘也会随之切换。中文优先识别 `Hans` 和 `Hant` 标记，再根据地区区分简繁。

可在顶部语言菜单手动切换，选择仅保存在当前浏览器的 `myaiworld.language` 中。选择“跟随浏览器”即可清除手动偏好。切换语言会保留已选地块。翻译和匹配规则见 [frontend/src/i18n](frontend/src/i18n)。

## 工作区

| 路径 | 责任 |
| --- | --- |
| [frontend](frontend) | React + Vite，Babylon.js 三维视图、选地与浏览器钱包入口 |
| [backend](backend) | Fastify 登录会话、玩家数据库、世界快照与 WebSocket 在线连接 |
| [packages/protocol](packages/protocol) | 各端共享的类型、接口和登录消息格式 |
| [packages/game-core](packages/game-core) | TypeScript 纯规则，包括探索边界、模拟计费和建筑结构 |
| [world-node](world-node) | 独立的玩家端存储模块，与游戏后端和区块链数据隔离 |
| [blockchain/vara](blockchain/vara) | Vara 节点、Rust / Sails 合约、TypeScript SDK 和部署工具 |
| [docs/requirements](docs/requirements/README.md) | 产品约束、架构和各阶段验收要求，包含尚未实现的目标 |

## 连接与配置

- [GET /api/health](http://127.0.0.1:3001/api/health) 只检查服务可用性。
- [GET /api/world](http://127.0.0.1:3001/api/world) 返回 Aurora 沙盘快照、探索边界和演示价格。用 `?country=solara` 查询另一国。刷新后选格清空。
- [GET /api/networks/vara](http://127.0.0.1:3001/api/networks/vara) 校验创世哈希，查询网络名、币种、精度、最终确认区块哈希与高度。12 秒内共享查询。节点不可达或校验失败返回 503，不伪造链数据。其他网络暂返回 404。
- `/ws` 广播本进程的连接数，例如 `{"type":"presence","sessions":2}`。刷新、开新标签和断线重连都会改变此值。
- 可选配置见 [.env.example](.env.example)。默认连接本机开发链，预期创世哈希固定在[网络配置](blockchain/vara/sdk/config.ts)中。切勿将私钥、助记词或带密钥的节点地址提交到仓库。

## 下一步

下一步建议验证资源交易和库存交割。公开网络探索、角色同步和 AI 推理服务尚未实现。详见[国家与身份](docs/requirements/world-passport.md)、[经济体系](docs/requirements/economy.md)和[开发架构](docs/requirements/architecture.md)。
