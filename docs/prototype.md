# Breadboard prototype: first bring-up

For the photographed 30-pin board with **both modules mounted on the breadboard**, use the [exact board placement and five jumper connections](breadboard-placement.md).

Development-board header layouts vary; follow your actual board's printed pin labels and the table below. The placement guide defines specific row and column coordinates for this board.

## Hardware and wiring

Target: **ESP32-WROOM-32 on a USB development board**, an MPU6050 I²C breakout (often labeled GY-521), breadboard, jumper wires and a USB **data** cable. A bare WROOM module needs additional power/programming circuitry; these instructions assume a development board.

Disconnect USB while wiring. Match the printed pin labels on each module rather than its position on the breadboard.

| ESP32 development board | MPU6050 breakout |
| --- | --- |
| 3V3 | VCC / VIN (check the breakout's supply specification) |
| GND | GND |
| GPIO21 | SDA |
| GPIO22 | SCL |
| GND | AD0 (selects address `0x68`) |

INT, XDA and XCL are unused. Firmware also accepts address `0x69` if AD0 is tied to 3V3. Use 3.3 V logic throughout; check that your breakout is compatible with a 3.3 V supply and has I²C pull-ups to 3.3 V. Some breakout regulator arrangements need a different supply; confirm the module before changing wiring. Seat the ESP32 so its two pin rows are on separate breadboard strips. If it covers the usable rows, use two breadboards or jumper extensions.

GPIO21 / GPIO22 are the defaults for a generic ESP32, documented in [Espressif's I²C reference](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/i2c.html). Change `TIDE_SDA_PIN` / `TIDE_SCL_PIN` in `firmware/tilt-controller/platformio.ini` if your carrier board requires other pins.

## Toolchain

Install [PlatformIO Core](https://docs.platformio.org/en/latest/core/installation/index.html) in a Python virtual environment, or install the PlatformIO IDE extension in VS Code. Core setup from the repo root:

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install platformio==6.1.18
npm ci
npm run firmware:build
pio device list
```

The PlatformIO config pins the ESP32 platform. PlatformIO downloads the compiler and Arduino framework on the first build; an internet connection is required. The local `mpu6xxx.h` driver uses the core Wire library and supports MPU6050 (`WHO_AM_I=0x68`) and MPU6500 (`WHO_AM_I=0x70`) with model-specific configuration and temperature conversion. No external sensor library is required.

The supplied physical module repeatedly reported `0x70` even though its carrier board is labeled MPU6050. That is consistent with MPU6500 identity; the earlier MPU6050-only driver rejected it. Address and identity are different: this module acknowledges I²C address `0x68` but returns identity `0x70` from register `0x75`. Firmware now reports the selected `sensorModel` instead of pretending it is an MPU6050. Physical measurement validation remains pending.

## Upload and inspect

Connect the ESP32 by USB. If only one board is attached:

```sh
npm run firmware:upload
npm run firmware:monitor
```

If detection is ambiguous, use the port reported by `pio device list`:

```sh
pio run -d firmware/tilt-controller -t upload --upload-port /dev/cu.YOUR_DEVICE
pio device monitor -d firmware/tilt-controller --port /dev/cu.YOUR_DEVICE
```

Some development boards require holding BOOT while the uploader is connecting. Close the serial monitor before uploading or opening another connection. If no serial port appears, check the data cable and the USB-to-serial chip on the development board before installing a driver for that chip.

Expected output after ROM boot messages:

```json
{"type":"device.status","message":"MPU6050 ready; reporting at 10 Hz"}
```

Then one `imu.sample` JSON object per line, roughly every 100 ms. A missing sensor prints a status message every two seconds; firmware does not emit substitute measurements.

For a detected MPU6500 the ready message is `MPU6500 ready; reporting at 10 Hz`. Both the ready status and measurement records include `sensorModel`.

### If the sensor is not detected

Firmware now reports configured SDA/SCL pins, probes at `0x68` and `0x69`, and reads the chip identity before driver initialization. Earlier firmware used one generic missing-sensor message for several different failures; that message alone cannot identify a wiring fault.

| Diagnostic | Meaning / next check |
| --- | --- |
| `probeCode: 0` | A device acknowledged that address; this alone does not identify an MPU6050. |
| `probeCode: 2` | Address was not acknowledged. Check power, ground, SDA/SCL connections and actual breadboard rows. |
| Other nonzero probe code | The transaction failed; check bus connections and inspect the ESP32 Wire error definition for that code. A timeout/bus error is not a valid sensor response. |
| `whoAmI: "0x68"` | Expected identity for the MPU6050, regardless of whether its I²C address is 0x68 or 0x69. |
| `whoAmI: "0x70"` | MPU6500 identity; selects the MPU6500 profile. A carrier's silkscreen may not match the installed chip. |
| Other chip ID | Unsupported model; confirm the chip and communication before choosing another driver. |
| ID read failed | Address acknowledged but register transaction failed; check for intermittent bus/power/contact problems. |

For hardware checks, disconnect USB before moving wires. Verify sensor VCC reaches ESP32 3V3 and sensor GND reaches ESP32 GND, including continuity across any split power rails. Verify SDA reaches GPIO21 and SCL GPIO22 through separate, accessible breadboard holes in the appropriate rows. A multimeter can confirm continuity while unpowered and measure VCC-to-GND at the sensor when powered. Do not assume an indicator LED proves the entire sensor is powered correctly. If AD0 lacks an onboard bias, tie it to GND to select a defined address. Calibration does not fix a failure to communicate.

After uploading the updated firmware, open Monitor at 115200 baud, press EN and capture the configured-pin message plus both address-probe results and any chip ID. These observations distinguish a physical-bus problem from driver/model identification without guessing from appearance.

The fixed driver profile uses ±8 g, ±500 degrees/second, roughly 20 Hz filtering and a 100 Hz internal sample rate, with telemetry still emitted at 10 Hz. Configuration writes are checked by reading back each register. The MPU6500's separate accelerometer filter is configured only for that model; chip temperature uses its own formula. Sensor blocks must be read completely before a measurement is published. Reference: [InvenSense MPU6500 register map](https://www.ic-components.sk/files/5b/MPU-6500.pdf) and [MPU6500 product specification](https://file01.andesource.com/dkpdf/MPU-6500_002.pdf).

## Record hardware readings

Quit the existing monitor, then start this pipeline from the repo root. Substitute your board's serial port:

```sh
pio device monitor -d firmware/tilt-controller --port /dev/cu.YOUR_DEVICE --quiet --raw | node apps/collector/src/index.js --output data/first-hardware.jsonl
```

This monitor configuration preserves JSON lines without prefixes. ROM chatter is ignored; status messages go to stderr; validated samples append to disk. Malformed JSON objects or invalid samples are reported and cause exit code 1 when collection ends. Press Ctrl+C to stop. Records are written synchronously as they arrive, so previously saved lines remain on interruption.

## Bench acceptance checklist

1. Start with the sensor flat, component side up. Expect Z acceleration near +9.8 m/s², X/Y near zero, roll/pitch near zero and both controls zero. Check the sensor's printed axis markings if its mounting differs.
2. Slowly tilt around X: roll changes. Slowly tilt around Y: pitch changes. Controls have an 8° deadzone and saturate at 35°. Positive roll gives positive steering; negative pitch gives positive throttle. Reorient the module or change the mapping later to fit the intended controller grip.
3. Hold still at an angle: values should settle in about a second. Raw sensor readings remain unsmoothed; only the acceleration used for tilt receives an exponential moving average.
4. Power off, disconnect the MPU6050, and restart. Expect a missing-sensor message with no measurement records. Power off, reconnect and restart; measurements should resume. During normal use the firmware also probes for connection loss and retries, but avoid moving live breadboard wires to test this.
5. Save a capture and confirm records have `source: "hardware"` and an `esp32-...` device ID. Unplugging USB stops the stream. Uptime and sequence reset on reboot.

Record observations before calling the hardware prototype validated. The first version has no offset calibration, gyro fusion, heading, position, Wi-Fi transport, onboard storage or motors. MPU6050 temperature is chip temperature, not calibrated water temperature. Accelerometer tilt is disturbed by translation and vibration; it is suitable for the bench controller and requires further development for measurements on a moving boat.
