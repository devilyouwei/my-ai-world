# 工程边界与玩家流程

[项目首页](../../README.md) · [本机开发链](vara.md) · [产品架构](../requirements/architecture.md)

## 按玩家流程交付

| 顺序 | 玩家操作 | 本轮状态与验收 |
| --- | --- | --- |
| 1 | 浏览世界、连接钱包、签名登录 | 本轮已实现。未登录可浏览。按链和钱包地址恢复身份，签名不触发付款 |
| 2 | 进入 /vara，选择创世中心 | DEV 可切换悬浮地块和全域地图，无需护照 |
| 3 | 共边探索、独立购买 | DEV 支持竞探、退款和优先购买，也可直接买创世可售地 |
| 4 | 采集与开荒 | 公共地和自有土地可采木材与矿石。自有合格地块可用 2 木材和 1 矿石开荒 |
| 5 | 建国、治理、交易与 AI 建造 | 依[合约重构计划](vara-contracts.md)分阶段验收 |

每轮先在 dev 验证，交付可审查的改动与下一步建议，确认后再继续下一个玩家流程。公开网络联调和主网发布分别进行。

## 可独立迁出的工作区

| 工作区 | 职责 | 可依赖的内部包 |
| --- | --- | --- |
| [packages/protocol](../../packages/protocol) | 共享数据类型、钱包与验签接口、登录消息格式 | 无 |
| [packages/game-core](../../packages/game-core) | 探索边界、沙盘计费与结构描述，不依赖渲染引擎 | @myaiworld/protocol |
| [world-node](../../world-node) | 玩家端存储，数据与后端和链节点分开 | 按需引用公共类型 |
| [blockchain/vara](../../blockchain/vara) | Vara 节点和配置、RPC、钱包插件、验签、链上测试、[合约目录](../../blockchain/vara/contracts/) | @myaiworld/protocol |
| [backend](../../backend) | 签名登录、会话存储、大陆配置、WebSocket | 协议包、游戏规则包及 [network.ts](../../backend/src/network.ts) 选用的链服务端入口 |
| [frontend](../../frontend) | 全大陆共用的界面、多语言、三维场景和登录交互 | 协议包、游戏规则包及 [networks.ts](../../frontend/src/networks.ts) 注册的浏览器钱包入口 |

链包通过 `@myaiworld/vara/wallet` 提供纯浏览器适配器，通过包主入口提供链查询和服务端验签，通过 `/runtime` 提供开发节点启动能力。根目录 [scripts/run.mjs](../../scripts/run.mjs) 组装这些组件。前端和后端各自构建，通过 HTTP 和 WebSocket 通信。只有运行构建版时，根启动器才传入 `WEB_DIST` 让 API 兼任静态文件服务。

后续拆分仓库时，先构建协议包，再构建游戏规则包和各链适配包，分别分发版本化 npm 包。前后端各自安装匹配版本，保留各自的源码、测试、package.json 和 tsconfig.json，分别维护锁文件和 CI。当前内部包尚未发布，可用 `npm pack` 输出本地压缩包，再在独立目录以 `file:` 引用。新增链时在 `blockchain/<网络名>/` 实现相同接口，注册适配器并补充对应网络文案，不复制游戏界面。

## 数据隔离

- `blockchain/vara/.local/` 保存本机节点程序、链数据和独立脚本使用的测试文件。链上资产规则、产权和余额由对应网络管理。
- `backend/.local/<dev|test|main>/postgres/` 在首次访问会话库时创建，存储网络、规范化公开地址、创世哈希、来源、会话令牌摘要和到期时间。旧版会话在事务中按原玩家记录回填网络和地址，再删除自增编号及其引用。开发期采用单进程嵌入式 [PGlite](https://pglite.dev/docs/)。登录挑战暂存在当前进程，重启后未签署的挑战失效。多实例部署前需改用共享 PostgreSQL 和原子消费的一次性挑战存储。
- 浏览器保存语言、余额可见偏好、上次访问的国家路径、标签页视角和服务端签发的会话 Cookie。私钥由钱包管理。各工作区均忽略 `.local/`，Vite 拒绝读取该目录。

## 登录验收

1. 在根目录运行 `npm run dev`。打开[开发页](http://127.0.0.1:5173/)，选择 Vara 后顶部应为 Vara DEV，部署合约后未登录也能浏览各国真实地图。
2. 连接支持 [signRaw](https://polkadot.js.org/docs/extension/cookbook/) 的浏览器钱包，选择可用于本机链的账户。当前适配 sr25519 和 ed25519。连接只读取账户，点击“签名登录”才会请求签名。
3. 前端向 `POST /api/auth/challenge` 提交公开地址。服务端发出五分钟有效的随机数并绑定浏览器。前后端按共享协议各自生成登录消息，包含站点、用途、网络、创世哈希、钱包地址和到期时间。签名前在钱包核对内容。拒签后可重试。
4. `POST /api/auth/login` 消费挑战并验签。成功后发放 24 小时有效的 HttpOnly、SameSite=Strict 会话 Cookie，HTTPS 开启 Secure。刷新页面后通过 `GET /api/auth/session` 恢复当前链的钱包会话。服务端对钱包地址做规范化，同一公钥的不同 SS58 前缀不会产生多个玩家。
5. 点击“退出登录”调用 `POST /api/auth/logout`。“切换账户”会先注销当前会话，再显示钱包选择界面。若已连接的钱包通知当前账户不再可用，页面也会退出。刷新恢复会话不会重新授权插件。切换网络须重新登录。登录不购买护照，也不授予挖地权限。
6. 运行 `npm run check` 验证构建、重放拦截、跨站与跨网络隔离、会话恢复和注销。插件弹窗及真机兼容性另行验收。

本地默认接受 127.0.0.1 或 localhost 的前端和 API 端口。独立部署时用同一公共源反向代理 `/api` 和 `/ws`，设置 `APP_ORIGIN` 并保留原始 Host。应用端口只供可信代理访问。


## 世界导航验收

从世界入口进入 `/vara`，按[无主之地创世测试](vara.md#无主之地创世测试)核对中心、真实格号、探索与首售。浏览不要求登录。签名和付款分开，切换钱包后重读库存与优先权。生产静态服务对浏览器访问的 `/vara` 返回应用入口，API 和静态资源未命中仍返回 404。

## 旧版国别地图回归

下文涉及两国导航、护照和国别土地的数据流仅供旧版回归。

1. 打开 `/`，确认右上角只有带国旗的语言菜单，浏览器尚未查询会话、连接链节点或游戏 WebSocket。分别访问 `/vara/aurora` 和 `/vara/solara` 验证旧地图。大陆模型只用于导航。[应用入口](../../frontend/src/main.tsx) 通过场景接口分别注入世界地图和国家地图。
2. 游客通过 [Vara 只读适配器](../../blockchain/vara/sdk/atlas.ts) 获取国家、创世格与已确认地块。该接口不提供报价或签名。账户恢复后按国家核对护照，持照玩家再使用带交易功能的土地客户端。
3. 用同一地块链接分别以游客和地主身份访问，地形及余量应一致，操作权限应不同。刷新后保持位置。切换钱包、退出登录或会话失效后，旧护照与个人库存应消失。未签名的选格和交易报价不恢复。
4. 在大陆个人中心核对可用余额、钱包地址和各国护照，在国家个人中心核对本国护照、土地和库存。点击左上角标志返回世界，确认页面连接释放，再次进入大陆后恢复有效会话。
5. 生产静态服务对浏览器访问的 `/vara` 路径返回应用入口，API 和静态资源未命中时仍应返回 404。独立托管前端时需配置等效的 HTML 回退。

## 旧版国家与护照验收

1. 浏览器在 [features/passport](../../frontend/src/features/passport) 内完成资料填写、公开确认和付款预览。[UI](../../frontend/src/ui) 通过 [应用层](../../frontend/src/app) 切换国家，[三维引擎](../../frontend/src/engine) 只接收公开场景数据。
2. [Vara SDK](../../blockchain/vara/sdk/passport.ts) 按需加载，核验本机链身份，以同一最终区块读取两国和护照，报价使用原生币最小单位。登录会话恢复后，可直接查看已有护照，支付时重新授权相同公钥的钱包。
3. 只有点击签名付款才请求交易签名。消息入队后继续读取最终确认状态，核对护照资料和序号对应的持有人。超时、拒签或断线时先刷新查验，避免重复提交。后端不保存、颁发或撤销护照。
4. 大陆页和国家个人中心点选护照均只查看证件，关闭后保留当前位置。大陆页点击“进入国家”后清空之前的选格。进入本机链上地图后，[土地合约](../../blockchain/vara/contracts/land/README.md)向签发合约核验消息发送者的本国护照。导航记录和后端会话均不能授权过户或探索。


## 扩展头像与护照

- [头像与版式目录](../../frontend/src/features/passport/catalog.ts)将链上头像代号映射到动物，将网络和签发国代号映射到版式，并核对国家标识。新增动物使用未分配的代号，同步补齐五种语言的名称。代号 0、1、2、3 已分别分配给猫、鸟、鱼、兔。鱼退出新选项后仍可显示，未知代号显示通用图标。
- 在[美术资源目录](../../frontend/src/features/passport/art/)添加资源，由[资源映射](../../frontend/src/features/passport/artwork.ts)装载。版式由封面、内页风景和印章组成。新增国家先在链上注册，再配置版式。未知版式退回文字封面。仅改插画、布局或列表顺序时无需更改链上记录或后端。
- [护照组件](../../frontend/src/features/passport/PassportBook.tsx)管理开合状态和凭证入口。[装订与动画](../../frontend/src/features/passport/binding.css)通过同一进度控制证件旋转和上页翻折，合上时反向播放。[封面](../../frontend/src/features/passport/PassportCover.tsx)响应点击、键盘和滑动，[资料页](../../frontend/src/features/passport/PassportPages.tsx)渲染预览和已签发记录。首次切换到[链上凭证](../../frontend/src/features/passport/PassportProof.tsx)才查询历史区块。链特有的[代号编解码和指纹](../../blockchain/vara/sdk/passportCodes.ts)及[交易查询](../../blockchain/vara/sdk/passportReceipt.ts)由 Vara SDK 负责。

## 旧版国别土地探索的数据流

- [土地 SDK](../../blockchain/vara/sdk/land.ts) 先验证本机网络、程序地址与护照，再按最终区块读取地块、当前轮次和本人的登记与最近结算。后端的 `GET /api/atlas` 仅提供网络配置。
- [游戏规则](../../packages/game-core/src/index.ts) 以已知格计算可选边界。[探索界面](../../frontend/src/features/land) 收集选格和签名意愿。合约独立验证边界和金额，按轮次执行结算。
- [场景](../../frontend/src/engine/official/landscape.ts) 读取公开地形与资源。红旗表示已私有，公共地不插旗。刷新国家页会恢复当前地图并重新核验链上结果。游戏服务器与玩家节点无需保存权属副本。
