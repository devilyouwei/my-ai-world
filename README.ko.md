<h1 align="center">
  <img src="frontend/public/logo.svg" width="38" height="38" alt="" />
  MyAIWorld
</h1>

<p align="center">
  <a href="README.md">English</a> · <a href="README.zh-Hans.md">简体中文</a> · <a href="README.zh-Hant.md">繁體中文</a> · <a href="README.ja.md">日本語</a> · <strong>한국어</strong>
</p>

![숲속 마을과 화산 마을 사이로 흐르는 강에 짧은 나무다리가 놓여 있다. 왼쪽 위에는 설원, 오른쪽 아래에는 열대 해안이 보인다.](docs/assets/myaiworld-banner.jpg)

<p align="center"><strong>AI + Blockchain + Game</strong><br />
미지의 땅을 탐험하고, 내 땅에 상상 속 집을 지어 보세요.</p>

MyAIWorld는 블록체인 하나가 대륙 하나에 해당하는 공유 3D 세계입니다. 여정은 **Aurora**와 **Solara** 두 나라가 있는 **Vara** 대륙에서 시작합니다. 나라를 고르고 여권을 발급받아 다른 플레이어와 함께 지도를 한 칸씩 밝혀 보세요.

지금은 로컬 Vara 체인에서 땅을 탐험하고 소유권을 얻거나 목재와 광석을 채집할 수 있습니다. 스마트 컨트랙트가 각 토지의 소유자와 남은 자원량을 기록합니다. 앞으로는 원하는 집이나 가구를 말로 설명하고, AI가 만든 설계도를 검토한 뒤 직접 모은 재료로 만들 수 있도록 할 계획입니다.

## 빠른 시작

**macOS 또는 Linux**(arm64, x64)에서 **Node.js 24**, npm, Git, curl, xz를 지원하는 tar를 준비하세요. 새 체인에 컨트랙트를 배포하려면 [rustup으로 안정 버전의 Rust](https://rustup.rs/)와 Cargo도 설치하세요.

### 1. 로컬에서 월드 실행하기

```sh
git clone https://github.com/devilyouwei/my-ai-world.git
cd my-ai-world
npm ci
npm run dev
```

처음 실행하면 [Gear 2.2.1](https://github.com/gear-tech/gear/releases/tag/v2.2.1)을 다운로드하고 SHA-256 체크섬을 검증한 뒤 로컬 노드, API, 웹 앱을 시작합니다. 기본 설정에서는 `.env` 파일이나 시드 문구가 필요하지 않습니다.

터미널을 실행한 채로 [Vara 대륙](http://127.0.0.1:5173/vara)을 열어 **Vara DEV**와 **TVARA**가 표시되는지 확인하세요. 시작에 실패하면 5173, 3001, 9944 포트를 사용할 수 있는지 확인하세요.

### 2. 게임 컨트랙트 배포하기

체인을 새로 만들었거나 컨트랙트를 변경했다면 다른 터미널을 열고 저장소 루트에서 다음 명령을 실행하세요.

```sh
rustup target add wasm32v1-none
npm run vara:deploy
```

배포 스크립트는 여권, 토지, 채집 컨트랙트를 빌드합니다. 이미 배포된 컨트랙트가 일치하면 그대로 재사용합니다. [Aurora](http://127.0.0.1:5173/vara/aurora) 또는 [Solara](http://127.0.0.1:5173/vara/solara)에 방문자로 들어가 공개된 토지를 둘러보세요.

### 3. 개발용 토큰을 받고 로그인하기

메시지와 트랜잭션에 모두 서명할 수 있는 Vara 호환 브라우저 지갑을 연결하세요. 아래의 `YOUR_PUBLIC_ADDRESS`를 개발용 계정의 **공개 주소**로 바꾸고 실행하면 로컬 체인에서 사용할 수 있는 50 TVARA를 받습니다.

```sh
npm run vara:fund -- YOUR_PUBLIC_ADDRESS
```

로그인 메시지 서명은 무료입니다. 로그인한 뒤 나라를 고르고 여권을 신청하세요. 첫 여권이 발급되면 캐릭터 등록이 완료됩니다. 네트워크 수수료를 낼 수 있도록 TVARA를 충분히 남겨 두세요.

첫 번째 터미널에서 **Ctrl+C**를 누르면 서비스가 중지됩니다. 체인 데이터는 `blockchain/vara/.local/`에 저장되므로 `npm run dev`를 다시 실행하면 같은 월드로 돌아갈 수 있습니다.

## 구현된 기능

### 대륙과 국가

[세계 지도](http://127.0.0.1:5173/)에서 Vara 대륙으로 들어가세요. Aurora와 Solara는 여권, 토지 소유권, 보유 자원을 각각 관리합니다. Aurora 여권으로 Aurora를 탐험할 수 있으며 Solara에는 방문자로 들어갈 수 있습니다.

각 나라의 지도는 21 × 17칸입니다. 처음에는 **공유지 109칸**과 **미탐험 지역 248칸**으로 구성됩니다. 공개된 토지의 지형과 남은 자원량은 누구나 볼 수 있습니다. 아직 탐험하지 않은 곳의 자원은 표시되지 않습니다.

### 여권

동물 프로필 사진을 선택하고 캐릭터 이름을 입력하세요. 공개 메시지도 남길 수 있습니다. 서명하기 전에 내용을 확인하세요. 지갑 하나당 나라마다 양도할 수 없는 [여권](blockchain/vara/contracts/README.md) 한 권을 보유할 수 있습니다. 해당 체인에서 첫 여권을 발급한 나라와 발급일이 캐릭터의 출생지와 생일이 됩니다.

### 탐험과 토지

이미 공개된 토지와 변을 공유하는 땅을 **1~4칸** 선택하세요. 첫 유효 신청이 접수되면 12블록 동안 신청을 받습니다. 여러 플레이어가 같은 칸을 신청하면 마감 시 [토지 컨트랙트](blockchain/vara/contracts/land/README.md)가 해당 칸의 탐험자 한 명을 선정합니다.

| 로컬 개발 체인에서의 행동 | 비용(TVARA, 네트워크 수수료 별도) |
| --- | --- |
| 여권 발급 | 국가당 10 |
| 탐험 신청 | 칸당 10 선납 |
| 사유지 발견 | 10을 내고 소유권 취득 |
| 공유지 발견 | 2를 내고 8 환불 |
| 경쟁에서 선정되지 않은 경우 | 10 전액 환불 |

**내 토지**에서 소유한 땅의 위치를 확인하세요. 미리보기에서는 변을 맞댄 내 땅을 함께 강조합니다. 중간의 빈 곳은 그대로 두며 각 칸의 소유권은 별도로 유지됩니다. 정산 중에 화면을 닫아도 돌아와서 최근 결과를 확인할 수 있습니다.

### 자원 채집과 보관

한 번의 거래로 목재나 광석을 **1~10단위** 채집할 수 있습니다. 공유지에서는 누구나 채집할 수 있습니다. 사유지 소유자는 채집물에서 받을 몫을 정하거나 외부인의 채집을 막을 수 있습니다. [채집 컨트랙트](blockchain/vara/contracts/gather/src/lib.rs)는 토지별 잔여 자원량과 국가 및 지갑별 보유량을 기록합니다. 고갈된 자원은 다시 생기지 않습니다.

### 맞춤 설계 · 오프라인 프로토타입

`node docs/notes/blueprint-demo.mjs`를 실행해 [설계도 프로토타입](docs/notes/blueprints.md)을 사용해 보세요. 같은 디자인의 탁자 두 개가 놓인 방을 214바이트로 인코딩하고 직육면체 18개로 복원합니다. 게임과 별도로 실행되는 실험입니다.

## 계획 중인 기능

- **AI 건축 지원**. [안뜰이 있는 저택](docs/requirements/estate-example.md)처럼 짓고 싶은 건물을 설명하고 내 땅에서 배치를 미리 봅니다. 위치와 재료비를 확인한 뒤 서명해 건축을 시작합니다. [건축 설계 문서](docs/requirements/phase-b-building.md)
- **플레이어가 직접 설계하는 사물**. 가구, 방, 건물을 설계해 여러 곳에 배치하고 개별적으로 수정합니다. [플레이어가 운영하는 월드 노드](docs/notes/neighborhood.md)를 통해 공개 설계도를 공유합니다.
- **거래와 소유권 이전**. 자원을 교환하고 완제품을 판매하며 건물과 토지를 함께 양도합니다. [경제 시스템 설계](docs/requirements/economy.md)
- **월드 확장**. 플레이어 캐릭터를 동기화하고 공개 네트워크에서 게임을 지원하며 새 대륙을 개방할 예정입니다. 현재 Ethereum과 BSC는 지도에만 표시됩니다.

## 개발자 가이드

| 명령어 | 용도 |
| --- | --- |
| `npm test` | 노드 없이 오프라인 테스트 실행 |
| `npm run check` | 타입 검사, 빌드 및 오프라인 테스트 실행 |
| `npm run vara:node` | 앱을 다시 시작해도 로컬 노드를 계속 실행 |
| `npm run vara:contract` | Rust 컨트랙트 테스트 및 SDK 바인딩 생성 |
| `npm run build` 후 `npm start` | [3001번 포트](http://127.0.0.1:3001/)에서 빌드된 앱과 API 제공 |

[API 상태 확인](http://127.0.0.1:3001/api/health)으로 백엔드가 작동하는지 확인하고 [Vara 상태](http://127.0.0.1:3001/api/networks/vara)에서 연결된 체인 정보를 확인하세요. 공개 테스트넷과 메인넷은 현재 네트워크 확인과 지도 탐색만 지원합니다. RPC 설정과 로컬 컨트랙트 테스트 방법은 [네트워크 설정 가이드](docs/development/vara.md)와 [환경 변수 예시](.env.example)를 참고하세요.

[React와 Babylon.js 기반 클라이언트](frontend)는 [Fastify API](backend) 및 [Vara SDK와 컨트랙트](blockchain/vara)에 연결됩니다. [프로토콜 타입](packages/protocol)과 [게임 규칙](packages/game-core)은 별도의 공유 패키지에서 관리합니다. [월드 노드](world-node)는 플레이어 측 데이터 저장을 담당합니다. [아키텍처 가이드](docs/development/architecture.md)와 [설계 문서](docs/requirements/README.md)는 중국어로 작성되어 있습니다.

## 감사의 말

첫 대륙의 기반이 되는 네트워크를 제공해 주신 [Vara Network](https://vara.network/) 팀과 커뮤니티에 특별히 감사드립니다. [Gear 노드와 런타임](https://github.com/gear-tech/gear) 덕분에 로컬에서 체인 전체를 실행하고 여권, 토지 소유권, 자원 채집을 함께 테스트할 수 있습니다.

## 라이선스

MyAIWorld는 [GNU 일반 공중 사용 허가서 버전 3 이상(Classpath 예외 2.0 포함)](LICENSE)을 적용합니다. 이는 [Gear의 라이선스 조건](https://github.com/gear-tech/gear/blob/master/LICENSE)과 같습니다.

`SPDX-License-Identifier: GPL-3.0-or-later WITH Classpath-exception-2.0`
