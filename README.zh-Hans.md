<h1 align="center">
  <img src="frontend/public/logo.svg" width="78" align="middle" alt="" /><img src="frontend/public/wordmark.svg" width="222" align="middle" alt="My AI World" />
</h1>

![森林村庄与火山村庄隔河相望，木桥连接两岸。左上角是雪地，右下角是热带海岸。](docs/assets/myaiworld-banner.jpg)

<p align="center"><em>Let AI build the World on Blockchain.</em></p>

<p align="center">
  <a href="README.md">English</a> · <strong>简体中文</strong> · <a href="README.zh-Hant.md">繁體中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a>
</p>

**MyAIWorld** 是一场有趣的思想实验，也是一款充满乐趣的游戏。我们旨在通过 AI 与区块链构建一个真正的元宇宙（数字世界），模拟现实世界的生产、经济与社会运行机制。

**MyAIWorld** 首发支持 **[Vara Network](https://vara.network/)**。在这个世界里，每条区块链对应一块大陆。**Vara** 将成为我们的第一块大陆，玩家将在这里创造属于自己的世界。**Vara** 从一片没有国家和国界的土地开始。玩家无需护照就能探索、购地和采集资源。未来，居民还可以共同建立国家。

## 世界观

- **AI 驱动项目开发** — 整个项目完全由 AI（**OpenAI Codex**）开发。
- **区块链构建世界的基础设施** — 世界的经济体系、资产确权、交易结算与社会治理均建立在去中心化的区块链网络之上。
- **AI 为世界创造生产力** — 世界中的资源与资产均由 AI 创造，玩家可以通过自然语言设计和定制自己的数字资产。
- **人类负责世界的设计与决策** — 开发者设计世界的规则，玩家决定如何生活、创造与交易。人类负责想象与决策，AI 负责生产与执行。

**人类定义世界，AI 创造世界，区块链治理世界。**

**当前可在本地 Vara DEV 体验[无主之地](http://127.0.0.1:5173/vara)。** 这里尚无国家管辖，玩家已经可以拥有私人土地。上面的世界观描述了游戏的完整愿景。

## 快速开始

开发环境支持 **macOS 或 Linux**（arm64 或 x64）。请准备 **Node.js 24**、npm、Git、curl 和支持 xz 的 tar。首次在新链上部署合约时，还需[通过 rustup 安装稳定版 Rust](https://rustup.rs/) 和 Cargo。

### 1. 启动本地世界

```sh
git clone https://github.com/devilyouwei/my-ai-world.git
cd my-ai-world
npm ci
npm run dev
```

首次运行会下载 [Gear 2.2.1](https://github.com/gear-tech/gear/releases/tag/v2.2.1)，校验 SHA-256，然后启动本地节点、API 和网页应用。默认配置无需 `.env` 文件或助记词。

保持终端运行。打开 [Vara 大陆](http://127.0.0.1:5173/vara)，确认页面显示 **Vara DEV** 和 **TVARA**。如果启动失败，请检查 5173、3001 和 9944 端口是否可用。

### 2. 部署创世合约

新建链或修改合约后，另开一个终端，在仓库根目录运行以下命令。

```sh
rustup target add wasm32v1-none
npm run vara:genesis
```

脚本会构建或复用整个大陆共用的[无主之地合约](blockchain/vara/contracts/genesis/README.md)。打开[无主之地](http://127.0.0.1:5173/vara)，确认能看到 12 个创世中心。游客无需登录即可浏览。旧版 Aurora 和 Solara 的产权与库存独立保存，新世界无需部署旧版合约。

### 3. 领取开发币并登录

连接兼容 Vara 且支持消息签名和交易签名的浏览器钱包。使用开发账户，将下方的 `YOUR_PUBLIC_ADDRESS` 替换为该账户的**公开地址**，即可领取 50 TVARA，仅限本地链使用。

```sh
npm run vara:fund -- YOUR_PUBLIC_ADDRESS
```

用钱包签名登录，登录免费。钱包地址就是你在这条链上的身份。在已探索的平地登记出生，私人土地也可选。出生地不可更改。登记时一次性支付 1 TVARA，之后即可买地或探索。每笔交易都需单独签名，请为网络费和最低余额预留足够的 TVARA。

转移角色由发起方暂付 1 TVARA，签收后结算，撤销、拒收或到期全额退回。出生费和转移费均由项目方收取一半，另一半锁入无提现入口的合约。

在第一个终端按 **Ctrl+C** 停止服务。链数据保存在 `blockchain/vara/.local/`，再次运行 `npm run dev` 即可回到同一个世界。

## 当前玩法 · Vara DEV

### 选择起点

从[世界地图](http://127.0.0.1:5173/)进入 Vara，选择一个创世中心。全屏地图按真实坐标显示。点已探索地块可查看右上角的 3D 预览，拖动预览可以旋转。拉近地图，选择边缘的 `+` 向外探索。

首期开放 256 × 256 格。12 个随机分布的创世中心各揭晓 3 × 3 格，共 **108 格**，全部直接开放购买。随着探索推进，合约会自动开放更多区域。整个大陆的土地和资源都有总量上限。

### 先探索，再决定是否购地

**发现可售地，获得的是限时优先购买权。购地成功后才取得产权。** 公共地始终向所有人开放。下表仅列出[本地开发合约](blockchain/vara/contracts/genesis/README.md)的参数，网络费另计。

| 操作 | 本地开发链规则 |
| --- | --- |
| 登记探索 | 每次选择 1–4 格，每格都要与此前已揭晓的地块共边。每格预付 0.01 TVARA。 |
| 竞探结算 | 首笔登记开启 8 个区块的窗口。每轮最多 8 个账户，每个账户限登记一次。每格选出一名发现者，其余参与者收到该格探索费退款。 |
| 优先购地 | 新揭晓的可售地在 200 个区块内仅限发现者购买，到期后向所有人开放。创世待售地无需等待。 |
| 确认购地 | 每格 1 TVARA，每次可买 1–4 格，整批成交或全额退款。放弃购买不会退还已成功探索的费用。 |

在「我的土地」查看名下地块和优先购买权。断线重连后，先查最近一次回执再决定是否重试。合约将全部探索费和一半土地首售款锁存待销毁，另一半首售款支付给项目方。**开发链上尚未实际销毁代币。**

### 进入地块、采集与开荒

选择已揭晓地块，点击「进入地块」。你可以在俯瞰和第三人称漫游之间切换，查看相邻土地，点选树木或矿石。通过坐标链接 `/vara/land/<x>/<z>` 可以分享地块。

- **采集**。在公共地或自有土地上，每次可采集 1 单位木材或矿石。待售地禁止采集。资源有限，库存按钱包在整个 Vara 大陆统一记账。
- **开荒**。在海拔 1–3 的自有地块上，消耗 2 单位木材和 1 单位矿石即可完成整备。每格只能开荒一次。建造功能仍在规划中。

### 自定义设计 · 离线原型

运行 `node docs/notes/blueprint-demo.mjs` 体验[蓝图原型](docs/notes/blueprints.md)。示例用 214 字节记录一个房间和两张同款桌子，再用 18 个长方体还原场景。该实验独立于游戏运行。

## 计划功能

### 从聚落到国家

- **[共同建国](docs/requirements/founding.md)**。居民可以联署建国章程。建国改变行政管辖，原有产权和资源上限保持不变。具体成立条件仍在讨论。
- **[护照与公民身份](docs/requirements/world-passport.md)**。各国将发行自己的护照和货币，管理独立国库。持照者可代表国家拓疆，普通探索仍对所有人开放。
- **[社会治理](docs/requirements/fiscal-governance.md)**。民主国家的合格公民可投票决定税收和总统薪酬。投票需要质押，并持有本国有效护照达到规定时长。具体门槛待定。
- **[持续演进的世界](docs/requirements/continent.md)**。正式世界计划永久保留进度，创世时锁定可验证的地貌和资源上限。公共网络玩法及 Ethereum、BSC 等新大陆尚未开放。

### 建造与交易

- **[AI 辅助建造](docs/requirements/phase-b-building.md)**。用自然语言描述房屋、房间或家具，在相邻地块上预览蓝图，核对材料成本后签名建造。可通过[玩家运行的世界节点](docs/notes/neighborhood.md)分享可复用的设计。
- **[资产交易与产权转移](docs/requirements/phase-a-world.md)**。玩家可以出售资源和成品。固定建筑随土地一并交付，可移动物品独立记录产权。

### [玩家经济](docs/requirements/economy.md)

AI 生成设计所消耗的推理 Token 用于核算成本。玩家用国家货币支付 AI 服务、建造和商品费用，无需另购 AI 点数。例如，你可以设计一张桌子，用采集的木材制作，卖出后用所得资助下一次创作。

在 Vara 大陆，护照费、探索费和网络费将用原生代币支付。按设计，每成功揭晓一格收取的 **0.01 VARA** 探索费将全额销毁。各国的护照收入、政府售地收入和税收全部进入本国国库。

## 开发指南

| 命令 | 用途 |
| --- | --- |
| `npm test` | 运行离线测试，无需启动节点 |
| `npm run check` | 检查类型、构建项目并运行离线测试 |
| `npm run vara:node` | 单独启动本地节点，重启应用时保持节点运行 |
| `npm run vara:contract -- --genesis` | 测试创世合约并生成 SDK 绑定 |
| `npm run vara:genesis:test` | 在运行中的本地链上使用独立实例测试探索、购地与采集 |
| `npm run build` 后运行 `npm start` | 在[端口 3001](http://127.0.0.1:3001/) 提供构建后的应用和 API |

通过 [API 健康检查](http://127.0.0.1:3001/api/health)确认后端可用，通过 [Vara 状态](http://127.0.0.1:3001/api/networks/vara)查看当前连接的链。公共测试网和主网目前仅支持网络检查和地图导航。RPC 设置和本地合约测试步骤见[网络配置指南](docs/development/vara.md)和[环境变量示例](.env.example)。

[React 与 Babylon.js 客户端](frontend)连接 [Fastify API](backend) 和 [Vara SDK 与合约](blockchain/vara)。[协议类型](packages/protocol)和[游戏规则](packages/game-core)分别放在独立的共享包中。[世界节点](world-node)负责玩家端存储。更多细节见[架构指南](docs/development/architecture.md)和[设计文档](docs/requirements/README.md)（中文）。

## 致谢

特别感谢 [Vara Network](https://vara.network/) 团队和社区为我们的第一块大陆提供区块链网络。借助 [Gear 节点和运行时](https://github.com/gear-tech/gear)，我们可以在本地运行完整的链，测试从探索、购地到采集和开荒的全过程。

## 许可证

MyAIWorld 采用 [GNU 通用公共许可证第 3 版或更高版本（含 Classpath 例外 2.0）](LICENSE)，与 [Gear 的许可条款](https://github.com/gear-tech/gear/blob/master/LICENSE)一致。

`SPDX-License-Identifier: GPL-3.0-or-later WITH Classpath-exception-2.0`
