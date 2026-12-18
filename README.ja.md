<h1 align="center">
  <img src="frontend/public/logo.svg" width="38" height="38" alt="" />
  MyAIWorld
</h1>

<p align="center">
  <a href="README.md">English</a> · <a href="README.zh-Hans.md">简体中文</a> · <a href="README.zh-Hant.md">繁體中文</a> · <strong>日本語</strong> · <a href="README.ko.md">한국어</a>
</p>

![森の村と火山の麓の村を結ぶ小さな木の橋。左上には雪国、右下には南国の海岸が見える。](docs/assets/myaiworld-banner.jpg)

<p align="center"><strong>AI + Blockchain + Game</strong><br />
未知の土地を探し、自分の土地を手に入れ、思い描いた家を建てよう。</p>

MyAIWorld は、ブロックチェーンの一つひとつが大陸に対応する、みんなで遊べる 3D ワールドです。旅の出発点は **Vara** 大陸。**Aurora** と **Solara** のどちらかを選び、パスポートを手に入れて、ほかのプレイヤーと一緒に地図を 1 マスずつ広げましょう。

現在はローカルの Vara チェーンで、土地の探索や所有権の取得、木材や鉱石の採取ができます。各区画の所有者と資源の残量はスマートコントラクトに記録されます。今後は、建てたい家や作りたい家具を言葉で伝え、AI が生成した設計図を確認し、自分で集めた材料で形にできるようにする予定です。

## クイックスタート

**macOS または Linux**（arm64、x64）で、**Node.js 24**、npm、Git、curl、xz 対応の tar を用意してください。新しいチェーンにコントラクトをデプロイするには、[rustup で安定版の Rust](https://rustup.rs/) と Cargo もインストールします。

### 1. ローカルでワールドを起動する

```sh
git clone https://github.com/devilyouwei/my-ai-world.git
cd my-ai-world
npm ci
npm run dev
```

初回は [Gear 2.2.1](https://github.com/gear-tech/gear/releases/tag/v2.2.1) をダウンロードし、SHA-256 チェックサムを検証してから、ローカルノード、API、Web アプリを起動します。既定の設定では `.env` ファイルもシードフレーズも不要です。

ターミナルを開いたまま [Vara 大陸](http://127.0.0.1:5173/vara)にアクセスし、**Vara DEV** と **TVARA** が表示されることを確認してください。起動できない場合は、ポート 5173、3001、9944 が使用可能か確認してください。

### 2. ゲームのコントラクトをデプロイする

チェーンを新しく作成したときやコントラクトを変更したときは、別のターミナルを開き、リポジトリのルートで次のコマンドを実行します。

```sh
rustup target add wasm32v1-none
npm run vara:deploy
```

スクリプトはパスポート、土地、資源採取のコントラクトをビルドし、同じものがデプロイ済みなら再利用します。[Aurora](http://127.0.0.1:5173/vara/aurora) または [Solara](http://127.0.0.1:5173/vara/solara) にゲストとして入り、探索済みの区画を見てみましょう。

### 3. 開発用の通貨を受け取ってログインする

メッセージとトランザクションの両方に署名できる Vara 対応のブラウザウォレットを接続します。下の `YOUR_PUBLIC_ADDRESS` を開発用アカウントの**公開アドレス**に置き換えて実行すると、ローカルチェーンで使える 50 TVARA を受け取れます。

```sh
npm run vara:fund -- YOUR_PUBLIC_ADDRESS
```

ログイン用メッセージへの署名は無料です。ログイン後、国を選んでパスポートを申請します。最初のパスポートが発行されるとキャラクターの登録が完了します。ネットワーク手数料の分も TVARA を残しておきましょう。

最初のターミナルで **Ctrl+C** を押すとサービスが停止します。チェーンのデータは `blockchain/vara/.local/` に残るので、もう一度 `npm run dev` を実行すると同じワールドに戻れます。

## 実装済みの機能

### 大陸と国

[世界地図](http://127.0.0.1:5173/)から Vara 大陸に入れます。Aurora と Solara はそれぞれ独立してパスポート、土地の所有権、所持品を管理します。Aurora のパスポートがあれば Aurora を探索でき、Solara にもゲストとして訪問できます。

各国の地図は 21 × 17 マスで、開始時点では **109 マスが公共用地**、**248 マスが未探索**です。探索済みの土地の地形や資源の残量は誰でも確認できます。未探索の土地の資源は表示されません。

### パスポート

動物のアイコンを選び、キャラクター名を入力します。任意で公開メッセージも添えられます。内容を確認してから署名してください。各ウォレットが所持できる[パスポート](blockchain/vara/contracts/README.md)は各国 1 冊で、譲渡はできません。そのチェーンで最初に発行されたパスポートの発行国と発行日が、キャラクターの出身地と誕生日になります。

### 探索と土地

探索済みの土地と辺を共有する区画を **1〜4 マス**選びます。最初の有効な申請から 12 ブロックの間、参加を受け付けます。同じマスに複数の申請があった場合、締め切り時に[土地コントラクト](blockchain/vara/contracts/land/README.md)がそのマスの探索者を 1 人選びます。

| ローカル開発チェーンでの操作 | 費用（TVARA、ネットワーク手数料は別途） |
| --- | --- |
| パスポートの取得 | 各国 10 |
| 探索の申し込み | 各マス 10 を前払い |
| 私有地を発見 | 10 を支払い、所有権を取得 |
| 公共用地を発見 | 2 を支払い、8 が返金される |
| 抽選に外れた場合 | 10 が全額返金される |

「自分の土地」を開くと、所有する区画の位置を確認できます。プレビューでは辺でつながった土地が強調表示されます。間の空き地はそのままで、所有権も区画ごとに独立しています。精算中に画面を閉じても、次に訪れたときに直近の結果を確認できます。

### 資源採取と所持品

1 回の取引で木材または鉱石を **1〜10 単位**採取できます。公共用地では誰でも採取できます。私有地の所有者は取り分を設定したり、ほかのプレイヤーによる採取を禁止したりできます。[採取コントラクト](blockchain/vara/contracts/gather/src/lib.rs)が各区画の残量と、国およびウォレットごとの所持数を記録します。採り尽くした資源は再生しません。

### オリジナルの設計 · オフライン試作版

`node docs/notes/blueprint-demo.mjs` で[設計図の試作版](docs/notes/blueprints.md)を試せます。同じデザインのテーブルを 2 台置いた部屋を 214 バイトに符号化し、18 個の直方体で再現します。ゲームとは独立して動作します。

## 今後の予定

- **AI による建築支援**。[中庭のある邸宅](docs/requirements/estate-example.md)など、建てたいものを言葉で伝えます。自分の土地で配置と材料費を確認し、署名して建築を開始します。[建築の仕様](docs/requirements/phase-b-building.md)
- **プレイヤーによるデザイン**。家具や部屋、建物を設計し、複数配置して個別に調整できます。[プレイヤーが運営するワールドノード](docs/notes/neighborhood.md)を通じて設計図を公開・共有します。
- **取引と所有権の移転**。資源の交換、完成品の販売、建物を含む土地の譲渡に対応します。[経済システムの設計](docs/requirements/economy.md)
- **ワールドの拡張**。キャラクターの同期、公開ネットワークでのプレイ、新大陸の開放を予定しています。Ethereum と BSC は現在、地図上に表示されるだけです。

## 開発ガイド

| コマンド | 用途 |
| --- | --- |
| `npm test` | ノードを起動せずにオフラインテストを実行 |
| `npm run check` | 型チェック、ビルド、オフラインテストを実行 |
| `npm run vara:node` | アプリを再起動してもローカルノードを稼働させ続ける |
| `npm run vara:contract` | Rust コントラクトのテストと SDK バインディングの生成 |
| `npm run build` の後に `npm start` | ビルド済みのアプリと API を[ポート 3001](http://127.0.0.1:3001/) で提供 |

[API のヘルスチェック](http://127.0.0.1:3001/api/health)でバックエンドの稼働状況を、[Vara のステータス](http://127.0.0.1:3001/api/networks/vara)で接続先チェーンを確認できます。公開テストネットとメインネットではネットワークの確認とマップの移動のみ可能です。RPC の設定とローカルでのコントラクトテストについては、[ネットワーク設定ガイド](docs/development/vara.md)と[環境変数の設定例](.env.example)をご覧ください。

[React と Babylon.js のクライアント](frontend)は [Fastify API](backend) と [Vara SDK およびコントラクト](blockchain/vara)に接続します。[プロトコルの型定義](packages/protocol)と[ゲームのルール](packages/game-core)は別々の共有パッケージにまとめています。[ワールドノード](world-node)はプレイヤー側のデータ保存を担当します。[アーキテクチャガイド](docs/development/architecture.md)と[設計資料](docs/requirements/README.md)は中国語です。

## 謝辞

最初の大陸を支えるネットワークを提供してくださった [Vara Network](https://vara.network/) のチームとコミュニティに心より感謝します。[Gear のノードとランタイム](https://github.com/gear-tech/gear)のおかげで、ローカルでチェーン全体を動かし、パスポート、土地の所有権、資源採取の連携をテストできます。

## ライセンス

MyAIWorld は [GNU General Public License バージョン 3 以降（Classpath 例外 2.0 付き）](LICENSE)を採用しています。[Gear のライセンス条件](https://github.com/gear-tech/gear/blob/master/LICENSE)と同じです。

`SPDX-License-Identifier: GPL-3.0-or-later WITH Classpath-exception-2.0`
