<h1 align="center">
  <img src="frontend/public/logo.svg" width="38" height="38" alt="" />
  MyAIWorld
</h1>

<p align="center">
  <a href="README.md">English</a> · <strong>简体中文</strong> · <a href="README.zh-Hant.md">繁體中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a>
</p>

![森林村庄与火山村庄隔河相望，木桥连接两岸。左上角是雪地，右下角是热带海岸。](docs/assets/myaiworld-banner.jpg)

<p align="center"><strong>AI + Blockchain + Game</strong><br />
探索未知，拥有自己的土地，建造想象中的家园。</p>

MyAIWorld 是一个共享的三维世界，每条区块链对应一块大陆。旅程从 **Vara** 大陆开始，这里有 **Aurora** 和 **Solara** 两个国家。选一个国家，申领护照，和其他玩家一起逐格揭开地图。

目前，你可以在本地 Vara 链上探索、取得土地产权、采集木材和矿石。智能合约记录每块地的归属和资源余量。下一步，我们希望让你用自然语言描述房屋或家具，确认 AI 生成的蓝图后，用亲手采集的材料把它建出来。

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

### 2. 部署游戏合约

新建链或修改合约后，另开一个终端，在仓库根目录运行以下命令。

```sh
rustup target add wasm32v1-none
npm run vara:deploy
```

部署脚本会编译护照、土地和采集合约，并复用已有的匹配部署。你可以直接以游客身份进入 [Aurora](http://127.0.0.1:5173/vara/aurora) 或 [Solara](http://127.0.0.1:5173/vara/solara)，查看已揭晓的地块。

### 3. 领取开发币并登录

连接兼容 Vara 且支持消息签名和交易签名的浏览器钱包。使用开发账户，将下方的 `YOUR_PUBLIC_ADDRESS` 替换为该账户的**公开地址**，即可领取 50 TVARA，仅限本地链使用。

```sh
npm run vara:fund -- YOUR_PUBLIC_ADDRESS
```

签名登录免费。登录后选择国家，申领护照。第一本护照签发时，角色注册完成。请预留足够的 TVARA 支付网络费。

在第一个终端按 **Ctrl+C** 停止服务。链数据保存在 `blockchain/vara/.local/`，再次运行 `npm run dev` 即可回到同一个世界。

## 已实现功能

### 大陆与国家

从[世界地图](http://127.0.0.1:5173/)进入 Vara 大陆。Aurora 和 Solara 分别管理护照、土地产权和库存。持有 Aurora 护照即可在 Aurora 探索，也可以游客身份访问 Solara。

每个国家的地图为 21 × 17 格，初始有 **109 格公共地**和 **248 格未探索地块**。所有人都可以查看已揭晓地块的地形和资源余量。未探索地块的资源保持隐藏。

### 护照

选择动物头像，填写角色名，也可以留下一句公开留言。签名前请核对资料。每个钱包在每个国家限持一本不可转让的[护照](blockchain/vara/contracts/README.md)。在这条链上，首本护照的签发国和签发日期决定角色的出生地和生日。

### 探索与土地

选择与已揭晓区域共边的 **1–4 格**土地。首笔有效申请开启一轮为期 12 个区块的登记。如果多人选择同一格，[土地合约](blockchain/vara/contracts/land/README.md)会在本轮结束时为该格选出一位探索者。

| 本地开发链操作 | 费用（TVARA，网络费另计） |
| --- | --- |
| 申领护照 | 每国 10 |
| 登记探索 | 每格预付 10 |
| 发现私有地 | 支付 10，取得产权 |
| 发现公共地 | 实付 2，退回 8 |
| 竞争未胜出 | 全额退回 10 |

打开「我的土地」即可定位地块。预览会突出显示共边相连的自有土地，保留中间的空隙，各地块的产权依然独立。结算期间可以离开，回来后查看最近一次结果。

### 采集与库存

每笔交易可采集 **1–10 单位**木材或矿石。公共地向所有人开放。私有地的地主可设定采集分成，也可关闭对外采集。[采集合约](blockchain/vara/contracts/gather/src/lib.rs)记录各地块的资源余量，并按国家和钱包分别记录库存。资源采尽后不会再生。

### 自定义设计 · 离线原型

运行 `node docs/notes/blueprint-demo.mjs` 体验[蓝图原型](docs/notes/blueprints.md)。示例用 214 字节记录一个房间和两张同款桌子，再用 18 个长方体还原场景。该实验独立于游戏运行。

## 计划功能

- **AI 辅助建造**。描述你想建造的[庭院庄园](docs/requirements/estate-example.md)，在自己的土地上预览布局，核对摆放位置和材料成本，再签名确认建造。详见[建造方案](docs/requirements/phase-b-building.md)。
- **玩家自定义实体**。设计可复用的家具、房间和建筑，放置多个副本并单独调整，通过[玩家运行的世界节点](docs/notes/neighborhood.md)分享公开蓝图。
- **交易与产权转移**。交换资源，出售成品，将土地和建筑一并转让。详见[经济体系设计](docs/requirements/economy.md)。
- **世界扩展**。同步玩家角色，在公共网络上开放游戏，并逐步开放更多大陆。Ethereum 和 BSC 目前仅有地图入口，尚未开放。

## 开发指南

| 命令 | 用途 |
| --- | --- |
| `npm test` | 运行离线测试，无需启动节点 |
| `npm run check` | 检查类型、构建项目并运行离线测试 |
| `npm run vara:node` | 单独启动本地节点，重启应用时保持节点运行 |
| `npm run vara:contract` | 测试 Rust 合约并生成 SDK 绑定 |
| `npm run build` 后运行 `npm start` | 在[端口 3001](http://127.0.0.1:3001/) 提供构建后的应用和 API |

通过 [API 健康检查](http://127.0.0.1:3001/api/health)确认后端可用，通过 [Vara 状态](http://127.0.0.1:3001/api/networks/vara)查看当前连接的链。公共测试网和主网目前仅支持网络检查和地图导航。RPC 设置和本地合约测试步骤见[网络配置指南](docs/development/vara.md)和[环境变量示例](.env.example)。

[React 与 Babylon.js 客户端](frontend)连接 [Fastify API](backend) 和 [Vara SDK 与合约](blockchain/vara)。[协议类型](packages/protocol)和[游戏规则](packages/game-core)分别放在独立的共享包中。[世界节点](world-node)负责玩家端存储。更多细节见[架构指南](docs/development/architecture.md)和[设计文档](docs/requirements/README.md)（中文）。

## 致谢

特别感谢 [Vara Network](https://vara.network/) 团队和社区为我们的第一块大陆提供区块链网络。借助 [Gear 节点和运行时](https://github.com/gear-tech/gear)，我们可以在本地运行完整的链，联合测试护照、土地产权和资源采集。

## 许可证

MyAIWorld 采用 [GNU 通用公共许可证第 3 版或更高版本（含 Classpath 例外 2.0）](LICENSE)，与 [Gear 的许可条款](https://github.com/gear-tech/gear/blob/master/LICENSE)一致。

`SPDX-License-Identifier: GPL-3.0-or-later WITH Classpath-exception-2.0`
