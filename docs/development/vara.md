# Vara 开发与切网步骤

[返回项目首页](../../README.md) · [配置示例](../../.env.example) · [网络与创世哈希](../../blockchain/vara/sdk/config.ts)

日常开发使用 dev。功能在本机验证通过后，用 test 执行公共网络联调。完成测试后才进入 main 发布阶段。三个环境的账户余额、合约地址、区块和交易记录分别管理。相同的钱包地址可以出现在不同网络，切换环境不会迁移资产。

## 1. 首次准备

在仓库根目录用 Node.js 24 和 npm 运行 `npm ci`。macOS 和 Linux 的 arm64、x64 可自动安装 [Gear 2.2.1](https://github.com/gear-tech/gear/releases/tag/v2.2.1)，需要 curl 和能解压 xz 的 tar。无需全局安装 Gear、Rust 或 Docker。

- 默认无需创建 `.env`。旧版配置请移除 `VARA_RPC_URL` 和 `VARA_GENESIS_HASH`，改用 `VARA_NETWORK=dev`，保留其他自定义配置。
- 可选执行 `npm run vara:install` 提前安装。已有对应平台的官方压缩包时可用 `npm run vara:install -- /path/to/gear.tar.xz`。安装器先比对固定 SHA-256，再解压到 `blockchain/vara/.local/bin/gear`。后续复用已有程序并核对版本。
- 已安装且版本不符时，停止节点，备份数据并移走旧二进制后再安装。升级 Gear 前应一起核对发布包摘要、本地创世哈希和数据格式。

## 2. 日常开发

```sh
npm run dev
```

1. 启动脚本先检查 `127.0.0.1:9944`。端口空闲时启动单个 Gear 开发验证节点。已有节点时核对开发链创世哈希、链名、币种和精度后复用。端口被其他程序占用且校验失败时，脚本停止启动，不结束其他进程。
2. 在[沙盘](http://127.0.0.1:5173/)确认顶部显示 Vara DEV。打开[链状态](http://127.0.0.1:5173/api/networks/vara)，检查 `Development`、`TVARA`、12 位精度和最终确认高度。API 默认监听 3001，状态查询缓存 12 秒。游戏选地仍为模拟，刷新后清空。
3. 修改代码后运行 `npm run check`。该命令和 `npm test` 保持离线，便于 CI 运行。需要验证真实本地签名和出块时，执行下一节的测试。
4. 按 Ctrl+C 停止。脚本只关闭自己启动的节点。要让节点跨多次前后端重启持续出块，可先在独立终端执行 `npm run vara:node`，再从另一个终端启动项目。最后在节点终端按 Ctrl+C。

[节点脚本](../../blockchain/vara/node/gear.mjs)把 Gear 的数据目录固定为 `blockchain/vara/.local/data/`，使用回环地址、安全 RPC 方法、禁用遥测和自动发现。HTTP 和 WebSocket 共用 9944 端口。节点数据库和密钥与应用源码隔离，整个 `blockchain/vara/.local/` 不进入 Git 或前端构建。若需备份，先停止节点再复制数据目录。需要全新链时先移走数据目录并妥善保存，下次启动会重新创世。开发节点使用公开开发账户，仅供本机测试。

## 3. 可选的本地签名验证

将独立测试账户的 12 词助记词放在 `blockchain/vara/.local/mnemonic-seed.txt`，只用于开发链。执行以下命令。

```sh
chmod 600 blockchain/vara/.local/mnemonic-seed.txt
npm run vara:local
```

脚本会启动或复用开发链，使用默认 sr25519 账户本地验签。确认本机创世哈希、运行时和币种后，若余额低于 2 TVARA，由本机开发账户 Alice 发放 10 TVARA。测试账户签署 `system.remarkWithEvent`，终端输出已最终确认的区块哈希、交易哈希和扣费后余额。重启后可按区块哈希核对记录。

只有这个独立的签名脚本读取助记词。前端、API、普通启动、离线测试与 CI 均无需助记词。不要使用真实资产账户或把助记词写入环境变量、命令参数和 Git。该命令始终只连接本机，配置为 test 或 main 时直接拒绝运行。

## 4. 公共测试网与主网

先停止当前应用，再按需选择一条命令。临时参数只影响本次启动。配置优先级从高到低为命令参数、终端环境变量、根目录 `.env`、默认 dev。

| 环境 | 开发服务器 | 已构建应用 | 显示与用途 |
| --- | --- | --- | --- |
| dev | `npm run dev -- dev` | `npm start -- dev` | DEV · TVARA，本机私有链 |
| test | `npm run dev -- test` | `npm start -- test` | TEST · TVARA，公共测试网联调 |
| main | `npm run dev -- main` | `npm start -- main` | MAIN · VARA，正式发布时只读核验 |

构建产物首次运行前执行 `npm run build`。频繁使用同一环境时，可设置 `.env` 中的 `VARA_NETWORK` 后重新启动。切回日常开发时恢复 `dev`。test 和 main 均不会安装或启动本机节点，也不会读取本地签名文件。切网只改变读取和校验的链，登录使用链下消息签名，当前没有公开网络交易签名或部署命令。

公共网络使用 HTTPS JSON-RPC，须支持批量查询。2026-12-18 实测原测试网域名 `testnet.vara.network` 无法解析。如果获得可用且可信的同链节点，可在 `.env` 设置 `VARA_TEST_RPC_URL`。主网对应 `VARA_MAIN_RPC_URL`。切换服务商仍校验该环境固定的创世哈希、币种和精度。遇到 DNS 故障、错误创世哈希或不匹配的币种时，启动失败且不会自动切到其他网络。运行期间断线时，状态接口返回 503，沙盘保留模拟功能。

## 5. 本机护照合约

日常运行已有部署只需要 Node 和本机链。新建链或修改合约时，准备稳定版 Rust、Cargo 与 `wasm32v1-none` 目标。本机验证使用 Rust 1.100.1。通过 rustup 安装时可执行 `rustup target add wasm32v1-none`。构建脚本优先使用项目内可选的 `blockchain/vara/.local/cargo` 和 `.local/rustup`，也支持系统 PATH 中的 Cargo。依赖版本由 [Cargo.lock](../../blockchain/vara/contracts/Cargo.lock) 锁定。

在仓库根目录运行 `npm run dev`，保持节点在线。另开一个终端执行以下命令，确认该终端使用默认 dev 配置。

```sh
npm run vara:deploy
npm run vara:passport
```

第一条命令执行 Rust 测试，编译合约，部署或校验已有程序，并更新开发 SDK。第二条使用临时密钥向 Alice 领取开发币，实际签发两国护照并核对三个收款账户的余额变化。测试还提交重复购买、错误金额、无效国家和非法昵称，检查拒绝后仅产生网络费。测试期间请勿并行向这三个账户转账。整组交易需等待多个区块最终确认。

前端使用 [本机开发地址](http://127.0.0.1:5173/) 和支持消息及交易签名的 Vara 钱包。账户不足时，运行 `npm run vara:fund -- <钱包公开地址>`，把占位符替换成地址。每次增加 50 TVARA。部署、回归与补款均使用内置开发账户，均不读取个人助记词，也不支持公共网络。

在“国家护照”中先确认资料公开，再核对每本 10 TVARA、8 与 2 的分成和预计网络费。余额还要覆盖燃料预留及最低保留余额。拒签不发交易。已广播的交易不会因关闭页面而取消，返回后应先重新查验。若未读到合约，检查浏览器地址、节点、本机部署和 [SDK 程序地址](../../blockchain/vara/sdk/deployment.ts) 是否一致。更多细节见[合约说明](../../blockchain/vara/contracts/README.md)。

## 6. 本机土地探索

运行 `npm run dev`，另开终端执行 `npm run vara:deploy`。该命令依次核对护照与土地程序，保留相同版本的部署。通过护照进入国家后，顶部标记切换为“链上探索”。选格后核对预付款、公共地差额及网络预留，签名登记。确认后查看封单高度、剩余区块和逐格结算。刷新页面后从同一本护照重新进入即可。钱包拒签或节点断线时先核对原登记，避免重复操作。

`npm run vara:land` 用两名临时开发玩家实测跨国拒绝、同格竞争、确权、分账和退款。需要 Aurora 空闲，至少有三个可选格。**每次成功会在持久化的本机地图永久揭晓三格**，并留下临时账户的记录。请勿在回归期间同时向三个收款账户转账或提交其他探索申请。该命令不属于日常离线测试。

若延迟任务未执行，超过封单高度 12 个区块后可用 `npm run vara:expire -- aurora <轮次>` 触发全额退款。Solara 使用 `solara`。工具和合约都会检查轮次及截止高度，已结算轮次不可重放。详见[本机地图参数和验证边界](../../blockchain/vara/contracts/land/README.md)。
