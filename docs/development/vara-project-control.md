# Vara 项目收款与密钥轮换

**已接入本地 DEV v8。** [Genesis](../../blockchain/vara/contracts/genesis/src/lib.rs) 构造时将 `developer` 固定为本链的 Pure Proxy 收款地址 P。出生、签收角色转移和无主之地首售各自的项目分成进入 P。旧实例仍按原地址支付，已收款余额未迁移。锁存款、居民资产和未来国家国库不在授权范围内。

## 链上权限

| 主体 | 原生权限 | 操作 |
| --- | --- | --- |
| 收款账户 P | Pure Proxy，无直接签名私钥 | 持有项目分成，换钥保持地址不变 |
| 财务组 M | 2/3 多签，唯一的 Any 代理，延迟 30 块 | 公告付款、变更代理等调用，等待期满才能执行 |
| 独立安全组 G | 另三把密钥组成 2/3 多签，CancelProxy，延迟 0 | 对未执行公告行使否决权，不能支出 P 的资金 |
| 中继者 | 无代理权限 | 公告到期后代付网络费并提交与公告哈希匹配的原文 |

[部署工具](../../blockchain/vara/scripts/genesis.mjs) 检查开发链创世哈希和网络类型。首次部署时，M 通过 `multisig.asMulti` 创建自带延迟的 P，再公告添加 G。等公告成熟并执行后，根据原始创建者、区块、交易序号和代理参数重算 P，并核对链上只有表中两条代理且六个成员不同。任一校验失败都会停止部署。没有零延迟 Any 或部署者后门。SDK 打开世界时核对合约收款地址。

**所有脚本仅限本地测试。** 签名人从公开 DEV 测试路径派生，任何人都可以模拟任一成员。Alice 为测试账户提供押金和手续费并代发成熟调用。切勿向这些地址转入真实资产。运行时负责授权与延迟，命令行对可构造调用的限制只方便操作。掌握财务门槛的人仍可通过原生工具公告任意 Any 调用，包括更换安全组或新增代理。

## 操作演练

在仓库根目录启动 `npm run dev`。新链另开终端执行 `npm run vara:genesis`。首次启动需等待多笔最终确认和一次完整的公告期。已有世界的迁移限制见[开发步骤](vara.md)。

```sh
npm run vara:project -- status
npm run vara:project -- plan pay "$TO" 1000000000000
npm run vara:project -- inspect "$PREIMAGE"
```

- `status` 显示收款地址、可用和保留余额、两组签名人、已最终确认的高度、公告 `pending` 和未完成多签 `partial`。余额含测试拨款及押金，不能直接当作游戏收入。
- 将 `TO` 设为本地目标地址。金额使用整数最小单位，10¹² 单位等于 1 TVARA。`plan` 只读，输出 `hash`、`preimage` 与解码结果。将前两者分别保存为 `HASH`、`PREIMAGE`。签名人应独立核对网络、P、收款方、金额及所有内层调用。
- 公告仅含调用哈希。安全组应从独立渠道取得 SCALE 调用原文，用 `inspect` 解码并核对哈希和公告。对来源不明、内容缺失或异常的公告及时否决。

以下两次调用分别模拟财务组第 1、3 位签名人。第一个签名只建立待批准记录，第二个不同的签名使公告上链。从公告所在区块开始计算 30 块，DEV 约 90 秒，以区块高度为准。

```sh
npm run vara:project -- approve 1 "$HASH" pay "$TO" 1000000000000
npm run vara:project -- approve 3 "$HASH" pay "$TO" 1000000000000
npm run vara:project -- status
```

正常付款时，等最终高度达到公告的 `ready` 后提交原文。没有自动打款任务。

```sh
npm run vara:project -- execute "$HASH" pay "$TO" 1000000000000
```

若需要阻止付款，在公告期内尽早使用安全组签名，确保两次交易都能及时上链。确认公告已消失。到期后中继和否决可能竞争，已执行交易无法撤回。相同调用日后可被重新公告，仍需持续监控。

```sh
npm run vara:project -- veto 1 "$HASH"
npm run vara:project -- veto 2 "$HASH"
npm run vara:project -- status
```

只有一人签过时，首签人可用 `npm run vara:project -- cancel finance 1 "$OUTER_HASH"` 撤回自己的待批准请求并释放多签押金。安全组使用 `veto` 替换 `finance`。这里使用 `partial` 中对应的 `outerHash`。它与公告的内层调用哈希不同，撤回未完成多签不会删除已发布的公告。

## 换钥和恢复

1. 发现泄漏时，先核对所有待批准记录和已发布公告。停用受影响设备，及时否决危险公告。整组换钥前清理旧组的其他公告和未完成签名，避免遗留押金。
2. 用 `plan rotate finance` 或 `plan rotate veto` 替换前面命令的 `plan pay …`，在 `approve` 和 `execute` 中也同步替换 `pay …` 为同一 `rotate …`。两种换钥均由财务组签名并等待 30 块，现有安全组可以否决。DEV 使用下一组公开测试地址。
3. `utility.batchAll` 先加新组，再删旧组，保留原代理类型和延迟。检查 P 的可用资金能覆盖临时增设代理的押金。确认内层执行成功，核对新权限、余额和剩余公告。受理失败或超时后，先查最终状态，切勿盲目重发。
4. [部署清单](../../blockchain/vara/sdk/genesisDeployment.ts) 保存世界地址、P 和创建位置。`blockchain/vara/.local/project-*.json` 仅缓存公开的创建进度和换钥代数。已启用实例缺失缓存时会比对链上代理并搜索第 0 至 63 代，更高代数需恢复公开记录。未知代理、异常延迟或额外代理会阻断工具操作。此时应立即使用独立的原生客户端检查并处理链上授权。

## 回归与上线边界

- `npm run check` 覆盖门槛、异常代理、换钥顺序和付款参数。
- `npm run vara:project:test` 启动独立临时 Gear 节点，测试创建、越权、重复签名、提前执行、独立否决、延迟支付、防重放、财务换钥和旧授权失效。需要等待真实出块，结束后关闭临时节点。
- [游戏回归](vara.md) 使用隔离的世界合约验证分账，测试款仍实际进入本地项目账户。测试期间暂停对该账户的其他收支。

正式网络须另行接入独立签名人和硬件签名流程、核对目标运行时与押金、部署持续监控和告警，并重新演练。建议按目标网络实测出块速度选择约 48 小时的预警期。安全组无法独自替换财务组或找回已转出的币，持续恶意否决也能阻止换钥。财务组失去足够多的密钥时可能永久失去控制。没有万能恢复私钥。

## 设计参考

- [Decentraland DAO](https://docs.decentraland.org/dao/dao/how-does-the-dao-work) 将执行委员会与安全委员会分开，在执行前留出撤销窗口。
- [Aave 权限治理讨论](https://governance.aave.com/t/improve-permissions-management-on-aave-v2-and-define-a-better-strategy-for-access-control-roles-on-aave-v3/10802) 讨论了紧急处置和协议管理的权限拆分。
- [OpenZeppelin 权限管理](https://docs.openzeppelin.com/contracts/5.x/access-control) 说明了时间锁、执行和取消角色。[两步所有权交接](https://docs.openzeppelin.com/contracts/5.x/api/access) 用于核验新账户能接受控制权。
- [Polkadot Pure Proxy 指南](https://wiki.polkadot.com/learn/learn-guides-accounts-proxy-pure/) 给出多签轮换后保持收款账户不变的方式。[代理调用定义](https://docs.rs/pallet-proxy/latest/pallet_proxy/pallet/enum.Call.html) 说明公告和拒绝接口。实际可用能力以目标 Vara 运行时为准。
