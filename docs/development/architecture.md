# 工程边界与玩家流程

[项目首页](../../README.md) · [本机开发链](vara.md) · [产品架构](../requirements/architecture.md)

## 按玩家流程交付

| 顺序 | 玩家操作 | 本轮状态与验收 |
| --- | --- | --- |
| 1 | 浏览世界、连接钱包、签名登录 | 本轮已实现。未登录可浏览。复用原钱包登录保留 World ID，签名不触发付款 |
| 2 | 选择国家、填写公开资料、核对并购买护照 | 下一轮建议。先做 Vara 上的 Aurora 与 Solara，按国去重，链上确认签发后才完成注册 |
| 3 | 进入国家、领取符合条件的赠地或付费探索 | 待开发。先验证有无护照和跨国限制，再实现多格申请、公私地揭晓、退款、确权 |
| 4 | 采集、交易、AI 建造、转售 | 待开发。按[阶段要求](../requirements/README.md)验证资源守恒和独立交易 |

每轮先在 dev 验证，交付可审查的改动与下一步建议，确认后再继续下一个玩家流程。公开网络联调和主网发布分别进行。

## 可独立迁出的工作区

| 工作区 | 职责 | 可依赖的内部包 |
| --- | --- | --- |
| [packages/protocol](../../packages/protocol) | 共享数据类型、钱包与验签接口、登录消息格式、沙盘纯函数 | 无 |
| [blockchain/vara](../../blockchain/vara) | Vara 节点和配置、RPC、钱包插件、验签、链上测试、[合约目录](../../blockchain/vara/contracts/) | @myaiworld/protocol |
| [backend](../../backend) | 会话、玩家数据库、世界快照、WebSocket | 协议包及 [network.ts](../../backend/src/network.ts) 选用的链服务端入口 |
| [frontend](../../frontend) | 全大陆共用的界面、多语言、三维场景和登录交互 | 协议包及 [networks.ts](../../frontend/src/networks.ts) 注册的浏览器钱包入口 |

链包通过 `@myaiworld/vara/wallet` 提供纯浏览器适配器，通过包主入口提供链查询和服务端验签，通过 `/runtime` 提供开发节点启动能力。根目录 [scripts/run.mjs](../../scripts/run.mjs) 组装这些组件。前端和后端各自构建，通过 HTTP 和 WebSocket 通信。只有运行构建版时，根启动器才传入 `WEB_DIST` 让 API 兼任静态文件服务。

后续拆分仓库时，先构建协议包，再构建每条链的适配包，分别分发版本化 npm 包。前后端各自安装匹配版本，保留各自的源码、测试、package.json 和 tsconfig.json，分别维护锁文件和 CI。当前内部包尚未发布，可用 `npm pack` 输出本地压缩包，再在独立目录以 `file:` 引用。新增链时在 `blockchain/<网络名>/` 实现相同接口，注册适配器并补充对应网络文案，不复制游戏界面。

## 数据隔离

- `blockchain/vara/.local/` 保存本机节点程序、链数据和独立脚本使用的测试文件。链上资产规则、产权和余额由对应网络管理。
- `backend/.local/<dev|test|main>/postgres/` 在首次登录时创建，存储玩家 ID、规范化公开地址和会话摘要。开发期采用单进程嵌入式 [PGlite](https://pglite.dev/docs/)。登录挑战暂存在当前进程，重启后未签署的挑战失效。多实例部署前需改用共享 PostgreSQL 和原子消费的一次性挑战存储。
- 浏览器只存语言偏好和服务端签发的会话 Cookie。私钥由钱包管理。各工作区均忽略 `.local/`，Vite 拒绝读取该目录。

## 登录验收

1. 在根目录运行 `npm run dev`。打开[开发页](http://127.0.0.1:5173/)，顶部应为 Vara DEV，未登录也能浏览和模拟选地。
2. 连接支持 [signRaw](https://polkadot.js.org/docs/extension/cookbook/) 的浏览器钱包，选择可用于本机链的账户。当前适配 sr25519 和 ed25519。连接只读取账户，点击“签名登录”才会请求签名。
3. 前端向 `POST /api/auth/challenge` 提交公开地址。服务端发出五分钟有效的随机数并绑定浏览器。前后端按共享协议各自生成登录消息，包含站点、用途、网络、创世哈希、钱包地址和到期时间。签名前在钱包核对内容。拒签后可重试。
4. `POST /api/auth/login` 消费挑战并验签。成功后发放 24 小时有效的 HttpOnly、SameSite=Strict 会话 Cookie，HTTPS 开启 Secure。刷新页面后通过 `GET /api/auth/session` 恢复 World ID。服务端对钱包地址做规范化，同一公钥的不同 SS58 前缀不会产生多个玩家。
5. 点击“退出登录”调用 `POST /api/auth/logout`。更换账户前先退出。若已连接的钱包通知当前账户不再可用，页面也会退出。刷新恢复会话不会重新授权插件。切换网络须重新登录。登录不购买护照，也不授予挖地权限。
6. 运行 `npm run check` 验证构建、重放拦截、跨站与跨网络隔离、会话恢复和注销。插件弹窗及真机兼容性另行验收。

本地默认接受 127.0.0.1 或 localhost 的前端和 API 端口。独立部署时用同一公共源反向代理 `/api` 和 `/ws`，设置 `APP_ORIGIN` 并保留原始 Host。应用端口只供可信代理访问。
