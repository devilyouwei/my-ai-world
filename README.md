# MyAIWorld

一个共享世界，每条链对应一块大陆，每个国家维护独立的 Passport、土地和货币体系。首个大陆为 Vara。

**当前版本是可运行的开发沙盘。** 浏览器里可以旋转极光岛、点选相邻网格、预览批量探索费用，查看真实的 Vara 最终确认区块和本地服务的在线连接数。地图、国家和价格是示例。连接钱包仅在本页读取所选公开账户，不登录、不签名、不冻结资金。尚未部署资产合约。

## 本地运行

使用 Node.js 24 和 npm，在仓库根目录执行以下命令。

```sh
npm ci
npm run dev
```

打开 [浏览器沙盘](http://127.0.0.1:5173/)。API 默认监听 127.0.0.1:3001，Vite 代理 API 和 WebSocket。无需私钥、钱包、数据库或云端密钥。按 Ctrl+C 停止开发服务。

| 命令 | 用途 |
| --- | --- |
| `npm run check` | 类型检查、构建 Web 与 API、运行离线测试 |
| `npm test` | 运行语言匹配、地图、计费、RPC 与 WebSocket 测试 |
| `npm run build` 然后 `npm start` | 从 [同一服务](http://127.0.0.1:3001/) 提供前端产物和后端接口 |

## 本机 Vara 开发链签名测试

以下步骤使用独立的本地链。测试余额和记录只存在于这次运行的节点中，停止节点后清空。公共测试网需要单独的 RPC、可信创世哈希和该网络上的 TVARA。

1. 从 [Gear 官方构建站](https://get.gear.rs/#vara) 获取适合本机的 Gear 2.2.1，解压后在二进制所在目录运行以下命令。保留这个终端。

   ```sh
   ./gear --dev --no-prometheus --no-telemetry --rpc-methods Safe \
     --rpc-cors http://127.0.0.1:5173 --listen-addr /ip4/127.0.0.1/tcp/0 --rpc-port 9944
   ```

2. 如果要在沙盘查看本机区块，在项目根目录的 `.env` 中设置 [.env.example](.env.example) 末尾的本机 RPC 和创世哈希，重启 `npm run dev`。网络状态应显示 `Development` 和 `TVARA`。页面仍只读，选地费用仍为模拟值。
3. 仅为本地签名测试准备独立的 12 词测试助记词，存入项目根目录的 `mnemonic-seed.txt`，执行 `chmod 600 mnemonic-seed.txt`。该文件已被 Git 忽略，禁止使用存放真实资产的账户。前端、API 和 CI 均不读取该文件。
4. 在项目根目录执行 `npm run vara:local`。脚本用默认 sr25519 账户本地验签，再核对本机节点、创世哈希、开发链类型、运行时和币种。余额低于 2 TVARA 时，由本机开发账户 Alice 发放 10 TVARA。测试账户签署一笔 `system.remarkWithEvent`，脚本等待最终确认并输出区块哈希、交易哈希与余额。

签名脚本只连接 `ws://127.0.0.1:9944`，不会跟随沙盘的 RPC 配置切换到其他网络。每次运行会消耗少量本机测试币，不涉及护照、购地或合约部署。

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
- 可选配置见 [.env.example](.env.example)。默认只读连接 Vara 主网。切换网络须同时设置可信的 HTTP RPC 地址与预期创世哈希后重启。切勿将私钥、助记词或带密钥的节点地址提交到仓库。

## 下一步

优先验证国家护照与签名会话、测试链资产合约和事件索引。当前不具备真实交易、持久化、角色同步或 AI 推理服务。详见[国家与身份](docs/requirements/world-passport.md)、[经济体系](docs/requirements/economy.md)和[开发架构](docs/requirements/architecture.md)。
