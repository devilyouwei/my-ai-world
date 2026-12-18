# MyAIWorld

一个共享世界，每条链对应一块大陆，每个国家维护独立的 Passport、土地和货币体系。首个大陆为 Vara。

**当前版本是可运行的开发沙盘。** 浏览器里可以旋转极光岛、点选相邻网格、预览批量探索费用，查看真实的 Vara 最终确认区块和本地服务的在线连接数。地图、国家和价格是示例。连接钱包仅在本页读取所选公开账户，不登录、不签名、不冻结资金。尚未部署资产合约。

## 本地运行

日常开发默认使用本机 Vara 单节点私有链。准备 Node.js 24、npm、curl 和支持 xz 的 tar，在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

第一次启动会从 [Gear 官方构建站](https://get.gear.rs/#vara) 下载 Gear 2.2.1 并校验 SHA-256，支持 macOS 和 Linux 的 arm64、x64。以后直接运行 `npm run dev`，脚本会启动或复用本机节点，核验链身份后再启动 API 和前端。打开[浏览器沙盘](http://127.0.0.1:5173/)，确认顶部为 **Vara DEV**，计价单位为 **TVARA**。无需钱包或助记词。

按 Ctrl+C 停止本次启动的服务。节点程序和链数据保存在被 Git 忽略的 `.local/vara/`，重启后保留余额和交易记录。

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
| `npm test` | 运行离线单元测试，无需节点 |
| `npm run check` | 类型检查、构建 Web 与 API、运行离线测试 |
| `npm run build` 后 `npm start` | 从[同一服务](http://127.0.0.1:3001/)运行构建产物，遵循相同网络选择规则 |

## 界面语言

首次打开时，沙盘按浏览器的语言偏好顺序匹配简体中文、繁体中文、日语、英语和韩语。如果没有匹配项，就显示英文。浏览器跟随系统语言时，沙盘也会随之切换。中文优先识别 `Hans` 和 `Hant` 标记，再根据地区区分简繁。

可在顶部语言菜单手动切换，选择仅保存在当前浏览器的 `myaiworld.language` 中。选择“跟随浏览器”即可清除手动偏好。切换语言会保留已选地块。翻译和匹配规则见 [apps/web/src/i18n](apps/web/src/i18n)。

## 工作区

| 路径 | 责任 |
| --- | --- |
| [apps/web](apps/web) | React + Vite，Babylon.js 三维视图、选地与浏览器钱包入口 |
| [apps/api](apps/api) | Fastify 的世界快照、健康检查、链状态查询与 WebSocket 在线会话 |
| [packages/protocol](packages/protocol) | 共享数据类型、四邻域计算、示例费用上限 |
| [packages/chain](packages/chain) | 与游戏逻辑独立的只读 ChainReader，首个实现为 Vara HTTP JSON-RPC |
| [docs/requirements](docs/requirements/README.md) | 产品约束、架构和各阶段验收要求，包含尚未实现的目标 |

## 连接与配置

- [GET /api/health](http://127.0.0.1:3001/api/health) 只检查服务可用性。
- [GET /api/world](http://127.0.0.1:3001/api/world) 返回 Aurora 沙盘快照、探索边界和演示价格。刷新后选格清空。
- [GET /api/networks/vara](http://127.0.0.1:3001/api/networks/vara) 校验创世哈希，查询网络名、币种、精度、最终确认区块哈希与高度。12 秒内共享查询。节点不可达或校验失败返回 503，不伪造链数据。其他网络暂返回 404。
- `/ws` 广播本进程的连接数，例如 `{"type":"presence","sessions":2}`。刷新、开新标签和断线重连都会改变此值。
- 可选配置见 [.env.example](.env.example)。默认连接本机开发链，预期创世哈希固定在[网络配置](packages/chain/src/config.ts)中。切勿将私钥、助记词或带密钥的节点地址提交到仓库。

## 下一步

优先验证国家护照与签名会话、开发链资产合约和事件索引。游戏尚未实现真实资产交易、游戏状态持久化、角色同步或 AI 推理服务。详见[国家与身份](docs/requirements/world-passport.md)、[经济体系](docs/requirements/economy.md)和[开发架构](docs/requirements/architecture.md)。
