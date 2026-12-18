# 工程边界与玩家流程

[项目首页](../../README.md) · [本机开发链](vara.md) · [产品架构](../requirements/architecture.md)

## 按玩家流程交付

| 顺序 | 玩家操作 | 本轮状态与验收 |
| --- | --- | --- |
| 1 | 浏览世界、连接钱包、签名登录 | 本轮已实现。未登录可浏览。复用原钱包登录保留 World ID，签名不触发付款 |
| 2 | 选择国家、填写公开资料、核对并购买护照 | 本地开发链已实现 Aurora 与 Solara。每国按地址去重，链上确认签发后完成注册并可进入该国沙盘 |
| 3 | 进入国家、领取符合条件的赠地或付费探索 | 本机链已实现按国验照、多格登记、同格竞争、揭晓、退款和确权。赠地未启用 |
| 4 | 采集和库存 | 本机链已实现木材、矿石、私地授权与分成。[验收步骤](vara.md#7-本机资源采集) |
| 5 | 交易、AI 建造、转售 | 待开发。按[阶段要求](../requirements/README.md)验证资源守恒和独立交易 |

每轮先在 dev 验证，交付可审查的改动与下一步建议，确认后再继续下一个玩家流程。公开网络联调和主网发布分别进行。

## 可独立迁出的工作区

| 工作区 | 职责 | 可依赖的内部包 |
| --- | --- | --- |
| [packages/protocol](../../packages/protocol) | 共享数据类型、钱包与验签接口、登录消息格式 | 无 |
| [packages/game-core](../../packages/game-core) | 探索边界、沙盘计费与结构描述，不依赖渲染引擎 | @myaiworld/protocol |
| [world-node](../../world-node) | 玩家端存储，数据与后端和链节点分开 | 按需引用公共类型 |
| [blockchain/vara](../../blockchain/vara) | Vara 节点和配置、RPC、钱包插件、验签、链上测试、[合约目录](../../blockchain/vara/contracts/) | @myaiworld/protocol |
| [backend](../../backend) | 会话、玩家数据库、世界快照、WebSocket | 协议包、游戏规则包及 [network.ts](../../backend/src/network.ts) 选用的链服务端入口 |
| [frontend](../../frontend) | 全大陆共用的界面、多语言、三维场景和登录交互 | 协议包、游戏规则包及 [networks.ts](../../frontend/src/networks.ts) 注册的浏览器钱包入口 |

链包通过 `@myaiworld/vara/wallet` 提供纯浏览器适配器，通过包主入口提供链查询和服务端验签，通过 `/runtime` 提供开发节点启动能力。根目录 [scripts/run.mjs](../../scripts/run.mjs) 组装这些组件。前端和后端各自构建，通过 HTTP 和 WebSocket 通信。只有运行构建版时，根启动器才传入 `WEB_DIST` 让 API 兼任静态文件服务。

后续拆分仓库时，先构建协议包，再构建游戏规则包和各链适配包，分别分发版本化 npm 包。前后端各自安装匹配版本，保留各自的源码、测试、package.json 和 tsconfig.json，分别维护锁文件和 CI。当前内部包尚未发布，可用 `npm pack` 输出本地压缩包，再在独立目录以 `file:` 引用。新增链时在 `blockchain/<网络名>/` 实现相同接口，注册适配器并补充对应网络文案，不复制游戏界面。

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


## 国家与护照验收

1. 浏览器在 [features/passport](../../frontend/src/features/passport) 内完成资料填写、公开确认和付款预览。[UI](../../frontend/src/ui) 通过 [应用层](../../frontend/src/app) 切换沙盘，[三维引擎](../../frontend/src/engine) 只接收公开场景数据。
2. [Vara SDK](../../blockchain/vara/sdk/passport.ts) 按需加载，核验本机链身份，以同一最终区块读取两国和护照，报价使用原生币最小单位。登录会话恢复后，可直接查看已有护照，支付时重新授权相同公钥的钱包。
3. 只有点击签名付款才请求交易签名。消息入队后继续读取最终确认状态，核对护照资料和序号对应的持有人。超时、拒签或断线时先刷新查验，避免重复提交。后端不保存、颁发或撤销护照。
4. 点击进入国家后清空之前的选格。进入本机链上地图后，[土地合约](../../blockchain/vara/contracts/land/README.md)向签发合约核验消息发送者的本国护照。沙盘入口、后端会话和 World ID 均不能授权过户或探索。


## 土地探索的数据流

- [土地 SDK](../../blockchain/vara/sdk/land.ts) 先验证本机网络、程序地址与护照，再按最终区块读取地块、当前轮次和本人的登记与最近结算。后端的 `GET /api/world` 只提供沙盘和公共元数据。
- [游戏规则](../../packages/game-core/src/index.ts) 以已知格计算可选边界。[探索界面](../../frontend/src/features/land) 收集选格和签名意愿。合约独立验证边界和金额，按轮次执行结算。
- [场景](../../frontend/src/engine/official/landscape.ts) 读取公开地形与资源。红旗表示已私有，公共地不插旗。恢复会话后从护照页重新进入即可查验链上结果。游戏服务器与玩家节点无需保存权属副本。
