<h1 align="center">
  <img src="frontend/public/logo.svg" width="38" height="38" alt="" />
  MyAIWorld
</h1>

<p align="center">
  <strong>English</strong> · <a href="README.zh-Hans.md">简体中文</a> · <a href="README.zh-Hant.md">繁體中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a>
</p>

![A short wooden bridge crosses a narrow river between forest and volcano villages. Snowy and tropical shores peek into opposite corners.](docs/assets/myaiworld-banner.jpg)

<p align="center"><strong>AI + Blockchain + Game</strong><br />
Explore the frontier. Own a plot. Build what you imagine.</p>

MyAIWorld is a shared 3D world where each blockchain represents a continent. Your journey starts on **Vara**, home to **Aurora** and **Solara**. Pick a country, get a passport, and join other players in uncovering the map one plot at a time.

Today, you can explore, claim land, and gather wood and ore on a local Vara chain. Smart contracts record who owns each plot and how much of each resource remains. Our next goal is to let you describe a home or a piece of furniture, review an AI-generated blueprint, and build it with materials you gathered.

## Quick start

Use **macOS or Linux** on arm64 or x64 with **Node.js 24**, npm, Git, curl, and tar with xz support. To deploy the contracts on a fresh chain, install [stable Rust with rustup](https://rustup.rs/) and Cargo.

### 1. Start the local world

```sh
git clone https://github.com/devilyouwei/my-ai-world.git
cd my-ai-world
npm ci
npm run dev
```

The first run downloads [Gear 2.2.1](https://github.com/gear-tech/gear/releases/tag/v2.2.1), verifies its SHA-256 checksum, and starts a local node, API, and web app. The default setup needs no `.env` file or seed phrase.

Leave this terminal running. Open [Vara](http://127.0.0.1:5173/vara) and check for **Vara DEV** and **TVARA**. If startup fails, check that ports 5173, 3001, and 9944 are available.

### 2. Deploy the game contracts

In a second terminal, run these commands from the repository root on a fresh chain or after changing contracts.

```sh
rustup target add wasm32v1-none
npm run vara:deploy
```

The deployment script builds the passport, land, and gathering contracts and reuses matching deployments. Visit [Aurora](http://127.0.0.1:5173/vara/aurora) or [Solara](http://127.0.0.1:5173/vara/solara) to browse revealed plots as a guest.

### 3. Fund a player and sign in

Connect a Vara-compatible browser wallet that supports message and transaction signing. Use a development account and replace the placeholder below with its **public address** to receive 50 local TVARA.

```sh
npm run vara:fund -- YOUR_PUBLIC_ADDRESS
```

Sign the free login message, then choose a country and apply for a passport. Your first passport registers your character. Keep enough TVARA for network fees.

Press **Ctrl+C** in the first terminal to stop the services. Chain data persists in `blockchain/vara/.local/`. Run `npm run dev` to return to the same world.

## Implemented features

### Continents and countries

The [world map](http://127.0.0.1:5173/) opens onto Vara. Aurora and Solara each maintain their own passports, land titles, and inventories. A passport from Aurora lets you explore Aurora. You can still visit Solara as a guest.

Each country starts with **109 public plots** and **248 undiscovered plots** on a 21 × 17 grid. Everyone can inspect revealed terrain and remaining resources. The map keeps undiscovered resources hidden.

### Passports

Choose an animal portrait, a character name, and an optional public message. Review the details before signing. Each wallet can hold one non-transferable [passport](blockchain/vara/contracts/README.md) per country. Your first passport sets your birthplace and birthday on that chain.

### Exploration and land

Select **1–4 plots** that share an edge with revealed territory. The first valid entry opens a 12-block round. If several players choose the same plot, the [land contract](blockchain/vara/contracts/land/README.md) picks one explorer for that plot when the round closes.

| Local DEV action | Cost in TVARA, plus network fees |
| --- | --- |
| Get a passport | 10 per country |
| Enter an exploration round | 10 upfront per plot |
| Discover private land | Keep the title for the full 10 |
| Discover public land | Pay 2 and receive 8 back |
| Lose a contested plot | Receive the full 10 back |

Open **My Land** to locate your plots. The preview highlights connected holdings while preserving gaps and separate titles. You can leave during settlement and check your latest result when you return.

### Gathering and inventory

Gather **1–10 units** of wood or ore per transaction. Public plots are open to everyone. Private owners can set their share of the harvest or close a plot to visitors. The [gathering contract](blockchain/vara/contracts/gather/src/lib.rs) tracks supplies and inventory by country and wallet. Depleted deposits stay empty.

### Custom designs · offline prototype

Run `node docs/notes/blueprint-demo.mjs` to try the [blueprint prototype](docs/notes/blueprints.md). It encodes a room with two instances of the same table design in 214 bytes and reconstructs it from 18 boxes. This experiment runs outside the game.

## Planned features

- **AI-assisted building.** Describe a project such as a [courtyard estate](docs/requirements/estate-example.md), preview the layout on your land, check placement and material costs, and sign to build. [Building design](docs/requirements/phase-b-building.md)
- **Player-designed objects.** Create reusable furniture, rooms, and structures. Place multiple copies, customize individual pieces, and share public blueprints through [player-run world nodes](docs/notes/neighborhood.md).
- **Trade and ownership transfers.** Exchange resources, sell finished goods, and transfer land with its buildings. [Economy design](docs/requirements/economy.md)
- **A wider world.** Synchronize player characters, enable gameplay on public networks, and open additional continents. Ethereum and BSC are currently placeholders.

## Developer guide

| Command | Purpose |
| --- | --- |
| `npm test` | Run the offline test suite without a node |
| `npm run check` | Type-check, build, and run offline tests |
| `npm run vara:node` | Keep a local node running across app restarts |
| `npm run vara:contract` | Test Rust contracts and generate SDK bindings |
| `npm run build` then `npm start` | Serve the built app and API on [port 3001](http://127.0.0.1:3001/) |

Use [API health](http://127.0.0.1:3001/api/health) to check the backend and [Vara status](http://127.0.0.1:3001/api/networks/vara) to inspect the connected chain. Public testnet and mainnet support network checks and navigation only. See the [network setup guide](docs/development/vara.md) and [environment example](.env.example) for RPC settings and local contract tests.

The [React and Babylon.js client](frontend) connects to the [Fastify API](backend) and [Vara SDK and contracts](blockchain/vara). Shared [protocol types](packages/protocol) and [game rules](packages/game-core) live in separate packages. The [world node](world-node) handles player-side storage. The [architecture guide](docs/development/architecture.md) and [design documents](docs/requirements/README.md) are in Chinese.

## Acknowledgments

Special thanks to the [Vara Network](https://vara.network/) team and community for the network that powers our first continent. The [Gear node and runtime](https://github.com/gear-tech/gear) let us run a complete local chain and test passports, land titles, and gathering together.

## License

MyAIWorld uses the [GNU General Public License v3.0 or later with the Classpath exception 2.0](LICENSE), following [Gear’s licensing terms](https://github.com/gear-tech/gear/blob/master/LICENSE).

`SPDX-License-Identifier: GPL-3.0-or-later WITH Classpath-exception-2.0`
