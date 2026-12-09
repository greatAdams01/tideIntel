# TideIntel

TideIntel is waterway intelligence for better maps, field observations, and incident records that support local navigation and response.

The Niger Delta is our starting point, with a broader vision to support waterways and the communities that depend on them.

This repository starts with a **breadboard motion and tilt prototype** using an ESP32-WROOM-32 development board and an MPU6050/MPU6500 module. Firmware and local tools are implemented. The assembled physical module acknowledges I²C and reports MPU6500 identity `0x70` despite its MPU6050 carrier label; the driver now supports both models. Physical measurement validation remains pending. Mapping, GPS tracking, incident management and a boat simulation interface are later milestones.

## Tidelife: game direction and first campaign

**Tidelife is the world; Save the Delta is where its story begins.**

Tidelife is the planned browser game connected to TideIntel. Its purpose is to build an audience and explore revenue that can help fund TideIntel while the waterway intelligence product is being developed. Revenue and audience growth are goals, not established results. This section records the product direction for future agents and builders; the game is not yet implemented.

Tidelife will be heavily inspired by Lagos Life's accessibility and engagement, with its own identity, world and gameplay. Players will navigate waterways, respond to pollution and oil spills, use cleanup equipment, and negotiate with communities and simulated institutions. Their choices should visibly affect the waterway and the livelihoods around it.

### Start with one lake

The first playable world will centre on **a single lake**. Build a focused experience around its communities, fishing spots, pollution challenges, boat movement, equipment and negotiations. Begin publicity around this first lake during development and grow from that initial world. The lake's name, exact location and first mission remain to be decided.

- **Game name:** Tidelife.
- **First campaign:** Save the Delta, set in the Niger Delta.
- **Initial scope:** One lake, with a small, coherent set of playable activities before expanding.
- **Institutional gameplay:** Include a simulated NDDC role in the Delta campaign, such as project proposals, equipment support and funding negotiations. This is planned fictional gameplay, not a claim of official partnership or endorsement.
- **Monetisation direction:** Explore paid equipment and other optional purchases, alongside sponsorship opportunities. Pricing, progression balance and payment implementation remain open design decisions.

### Expand beyond the Delta

Tidelife is not geographically limited to the Niger Delta. Future campaigns can introduce lakes, rivers, creeks and coastal communities elsewhere, with their own environmental challenges, cultures and relevant institutions. Keep region-specific stories and institutions within their campaigns rather than making them requirements for every waterway.

Fishing, transport, trading and community development are possible future extensions of the world, not requirements for the first lake. The immediate priority is to make that first lake engaging and build publicity around it.

## Monorepo layout

The [brand identity kit](brand/README.md) contains Tideintel's Field Intelligence wordmark, colour and typography standards, graphic assets, and application templates. Open the [local brand reference](brand/index.html) to browse the assets.

```text
firmware/tilt-controller/  PlatformIO / Arduino C++ firmware
apps/collector/           Node.js serial-input recorder and test-data generator
apps/web/                 Tideintel website and animated waterway study
apps/waterway-3d/         Interactive 3D model of the western Niger Delta waterways
packages/telemetry/       Shared versioned telemetry contract and runtime validator
docs/                    Wiring, bring-up and protocol documentation
scripts/                 Repository checks
```

Node applications and shared packages use npm workspaces. Firmware has its own PlatformIO toolchain in the same repository. The public-facing website uses static HTML, CSS, and JavaScript; no web framework or database server is required.

## Website

```sh
npm run dev:web           # local website at http://127.0.0.1:4173
npm run check:web         # local resources, anchors and JavaScript syntax
npm run build:web         # deployable static output in apps/web/dist
```

The website explains Tideintel's purpose, current development, and planned field workflows. Its animated waterway is illustrative, not a geographic map or live navigation service. See the [website documentation](apps/web/README.md) for local development and accessibility details.

## Waterway 3D model

`apps/waterway-3d` is a separate browser model of the creeks around Warri, carved from SRTM elevation and OpenStreetMap hydrography with three.js. Its channels are estimated from OSM classes, not surveyed, and it carries no bathymetry.

```shell
npm run dev --workspace @tideintel/waterway-3d     # local model at http://127.0.0.1:4175
npm run build --workspace @tideintel/waterway-3d   # static output in apps/waterway-3d/dist
```

## Try the data flow without hardware

Install Node.js 22 or newer (24 is selected in `.nvmrc`), then run from the repo root:

```sh
npm ci
npm test
npm run demo
```

The demo generates 50 clearly labeled simulated samples over five seconds and saves them to `data/telemetry.jsonl`. Repeated runs append. Each record contains a host UTC `receivedAt` timestamp and a validated `sample`. Local captures are ignored by Git.

To choose another capture file:

```sh
node apps/collector/src/simulate.js | node apps/collector/src/index.js --output data/demo.jsonl
```

The simulator emits synthetic test readings; its zero gyroscope values are placeholders rather than a physical dynamics model.

## Build the breadboard prototype

For a browser simulator or Arduino IDE, use the standalone [sketch.ino](firmware/arduino/sketch/sketch.ino) and its [setup instructions](firmware/arduino/README.md). The existing PlatformIO workflow below remains available.

Follow [the wiring and bring-up guide](docs/prototype.md), including installing PlatformIO Core or the PlatformIO VS Code extension. With `pio` available on your shell PATH:

```sh
npm run firmware:build
npm run firmware:upload
npm run firmware:monitor
```

The default build targets an ESP32-WROOM-32 development board (`esp32dev`) with SDA on GPIO21 and SCL on GPIO22. The firmware probes I²C addresses `0x68` and `0x69`, retries when the sensor is absent, and sends measurements at 115200 baud / 10 Hz.

See [the telemetry contract](docs/telemetry.md) for units and field meanings. The MPU6050 supplies motion data; adding GPS and trustworthy geographic coordinates is a separate milestone. Current tilt estimates assume gravity dominates acceleration and are intended for a slowly moved tabletop controller.

## Checks

```sh
npm test                 # telemetry validation and recorder integration
npm run test:firmware    # tilt math with a local C++ compiler
npm run firmware:build   # actual ESP32 cross-compilation with PlatformIO
```

CI runs all three. A successful build does not replace testing on the assembled board.

## Next milestones

1. Assemble and validate the controller: sensor detection, level readings, axes, disconnect recovery and saved hardware samples.
2. Drive an interactive boat simulation from these controls; add connection-loss handling before consuming live controls.
3. Add GPS route collection, local buffering and field validation before claiming waterway mapping accuracy.
4. Introduce incident reporting and map views around verified field observations.
