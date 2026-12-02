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

The PlatformIO config pins the ESP32 platform and direct MPU6050 library version. PlatformIO downloads the compiler, Arduino framework and dependent sensor libraries on the first build; an internet connection is required. The sensor API and units follow [Adafruit's MPU6050 library](https://github.com/adafruit/Adafruit_MPU6050).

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
