<h1 align="center">
  <img src="frontend/public/logo.svg" width="38" height="38" alt="" />
  MyAIWorld
</h1>

<p align="center">
  <a href="README.md">English</a> · <a href="README.zh-Hans.md">简体中文</a> · <strong>繁體中文</strong> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a>
</p>

![森林村莊與火山村莊隔河相望，木橋連接兩岸。左上角是雪地，右下角是熱帶海岸。](docs/assets/myaiworld-banner.jpg)

<p align="center"><strong>AI + Blockchain + Game</strong><br />
探索未知，擁有自己的土地，建造想像中的家園。</p>

MyAIWorld 是一個共享的三維世界，每條區塊鏈對應一塊大陸。旅程從 **Vara** 大陸開始，這裡有 **Aurora** 和 **Solara** 兩個國家。選一個國家，申領護照，和其他玩家一起逐格揭開地圖。

目前，你可以在本機 Vara 鏈上探索、取得土地產權、採集木材和礦石。智慧合約記錄每塊地的歸屬和資源餘量。下一步，我們希望讓你用自然語言描述房屋或家具，確認 AI 生成的藍圖後，用親手採集的材料把它建出來。

## 快速開始

開發環境支援 **macOS 或 Linux**（arm64 或 x64）。請準備 **Node.js 24**、npm、Git、curl 和支援 xz 的 tar。首次在新鏈上部署合約時，還需[透過 rustup 安裝穩定版 Rust](https://rustup.rs/) 和 Cargo。

### 1. 啟動本機世界

```sh
git clone https://github.com/devilyouwei/my-ai-world.git
cd my-ai-world
npm ci
npm run dev
```

首次執行會下載 [Gear 2.2.1](https://github.com/gear-tech/gear/releases/tag/v2.2.1)，驗證 SHA-256，然後啟動本機節點、API 和網頁應用。預設設定無需 `.env` 檔案或助記詞。

保持終端機執行。打開 [Vara 大陸](http://127.0.0.1:5173/vara)，確認頁面顯示 **Vara DEV** 和 **TVARA**。如果啟動失敗，請檢查 5173、3001 和 9944 連接埠是否可用。

### 2. 部署遊戲合約

新建鏈或修改合約後，另開一個終端機，在儲存庫根目錄執行以下指令。

```sh
rustup target add wasm32v1-none
npm run vara:deploy
```

部署腳本會編譯護照、土地和採集合約，並沿用相符的既有部署。你可以直接以遊客身分進入 [Aurora](http://127.0.0.1:5173/vara/aurora) 或 [Solara](http://127.0.0.1:5173/vara/solara)，查看已揭曉的地塊。

### 3. 領取開發幣並登入

連接相容於 Vara 且支援訊息簽名和交易簽名的瀏覽器錢包。使用開發帳戶，將下方的 `YOUR_PUBLIC_ADDRESS` 替換為該帳戶的**公開地址**，即可領取 50 TVARA，僅限本機鏈使用。

```sh
npm run vara:fund -- YOUR_PUBLIC_ADDRESS
```

簽名登入免費。登入後選擇國家，申領護照。第一本護照簽發時，角色註冊完成。請預留足夠的 TVARA 支付網路費。

在第一個終端機按 **Ctrl+C** 停止服務。鏈資料保存在 `blockchain/vara/.local/`，再次執行 `npm run dev` 即可回到同一個世界。

## 已實作功能

### 大陸與國家

從[世界地圖](http://127.0.0.1:5173/)進入 Vara 大陸。Aurora 和 Solara 分別管理護照、土地產權和庫存。持有 Aurora 護照即可在 Aurora 探索，也可以遊客身分造訪 Solara。

每個國家的地圖為 21 × 17 格，初始有 **109 格公共地**和 **248 格未探索地塊**。所有人都可以查看已揭曉地塊的地形和資源餘量。未探索地塊的資源保持隱藏。

### 護照

選擇動物大頭貼，填寫角色名，也可以留下一句公開留言。簽名前請核對資料。每個錢包在每個國家限持一本不可轉讓的[護照](blockchain/vara/contracts/README.md)。在這條鏈上，首本護照的簽發國和簽發日期決定角色的出生地和生日。

### 探索與土地

選擇與已揭曉區域共邊的 **1–4 格**土地。首筆有效申請開啟一輪為期 12 個區塊的登記。如果多人選擇同一格，[土地合約](blockchain/vara/contracts/land/README.md)會在本輪結束時為該格選出一位探索者。

| 本機開發鏈操作 | 費用（TVARA，網路費另計） |
| --- | --- |
| 申領護照 | 每國 10 |
| 登記探索 | 每格預付 10 |
| 發現私有地 | 支付 10，取得產權 |
| 發現公共地 | 實付 2，退回 8 |
| 競爭未勝出 | 全額退回 10 |

打開「我的土地」即可定位地塊。預覽會醒目標示共邊相連的自有土地，保留中間的空隙，各地塊的產權依然獨立。結算期間可以離開，回來後查看最近一次結果。

### 採集與庫存

每筆交易可採集 **1–10 單位**木材或礦石。公共地向所有人開放。私有地的地主可設定採集分成，也可關閉對外採集。[採集合約](blockchain/vara/contracts/gather/src/lib.rs)記錄各地塊的資源餘量，並按國家和錢包分別記錄庫存。資源採盡後不會再生。

### 自訂設計 · 離線原型

執行 `node docs/notes/blueprint-demo.mjs` 體驗[藍圖原型](docs/notes/blueprints.md)。範例用 214 位元組記錄一個房間和兩張同款桌子，再用 18 個長方體還原場景。該實驗獨立於遊戲執行。

## 規劃中的功能

- **AI 輔助建造**。描述你想建造的[庭院莊園](docs/requirements/estate-example.md)，在自己的土地上預覽設定，核對擺放位置和材料成本，再簽名確認建造。詳見[建造方案](docs/requirements/phase-b-building.md)。
- **玩家自訂實體**。設計可重複使用的家具、房間和建築，放置多個副本並單獨調整，透過[玩家執行的世界節點](docs/notes/neighborhood.md)分享公開藍圖。
- **交易與產權轉移**。交換資源，出售成品，將土地和建築一併轉讓。詳見[經濟體系設計](docs/requirements/economy.md)。
- **世界擴展**。同步玩家角色，在公共網路上開放遊戲，並逐步開放更多大陸。Ethereum 和 BSC 目前僅有地圖入口，尚未開放。

## 開發指南

| 指令 | 用途 |
| --- | --- |
| `npm test` | 執行離線測試，無需啟動節點 |
| `npm run check` | 檢查型別、建置專案並執行離線測試 |
| `npm run vara:node` | 單獨啟動本機節點，重新啟動應用程式時保持節點執行 |
| `npm run vara:contract` | 測試 Rust 合約並生成 SDK 綁定 |
| `npm run build` 後執行 `npm start` | 在[連接埠 3001](http://127.0.0.1:3001/) 提供建置後的應用程式與 API |

透過 [API 健康檢查](http://127.0.0.1:3001/api/health)確認後端可用，透過 [Vara 狀態](http://127.0.0.1:3001/api/networks/vara)查看目前連接的鏈。公共測試網和主網目前僅支援網路檢查和地圖導航。RPC 設定和本機合約測試步驟見[網路設定指南](docs/development/vara.md)和[環境變數範例](.env.example)。

[React 與 Babylon.js 用戶端](frontend)連接 [Fastify API](backend) 和 [Vara SDK 與合約](blockchain/vara)。[協議型別](packages/protocol)和[遊戲規則](packages/game-core)分別放在獨立的共用套件中。[世界節點](world-node)負責玩家端儲存。更多細節見[架構指南](docs/development/architecture.md)和[設計文件](docs/requirements/README.md)（中文）。

## 致謝

特別感謝 [Vara Network](https://vara.network/) 團隊和社群為我們的第一塊大陸提供區塊鏈網路。借助 [Gear 節點和執行環境](https://github.com/gear-tech/gear)，我們可以在本機執行完整的鏈，聯合測試護照、土地產權和資源採集。

## 授權條款

MyAIWorld 採用 [GNU 通用公共授權條款第 3 版或更高版本（含 Classpath 例外 2.0）](LICENSE)，與 [Gear 的授權條款](https://github.com/gear-tech/gear/blob/master/LICENSE)一致。

`SPDX-License-Identifier: GPL-3.0-or-later WITH Classpath-exception-2.0`
