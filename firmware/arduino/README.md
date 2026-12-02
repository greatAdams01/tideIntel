# Standalone Arduino sketch

Open **`sketch/sketch.ino`**. This single file includes the tilt calculations and default I²C pins, so it does not require the monorepo's `tilt.h` or PlatformIO build flags.

## Browser simulator

1. Use an **ESP32** simulated board and MPU6050 peripheral. This is not an Arduino Uno sketch.
2. Paste the entire contents of `sketch/sketch.ino` into the simulator's sketch editor.
3. Make the following electrical connections in the simulator:

   | ESP32 | MPU6050 |
   | --- | --- |
   | 3V3 | VCC |
   | GND | GND |
   | GPIO21 | SDA |
   | GPIO22 | SCL |
   | GND | AD0 |

4. Make these Arduino libraries available through the simulator's supported dependency mechanism: **Adafruit MPU6050**, **Adafruit Unified Sensor**, and **Adafruit BusIO**. The pinned repo build uses Adafruit MPU6050 2.2.6. If dependencies are offered automatically, accept the required dependencies.
5. Keep `#define TIDE_SIMULATION 1`, run the simulation and open serial output at **115200 baud**.
6. Change the simulated MPU6050 acceleration/rotation inputs using whatever controls the simulator provides. The sketch reads the simulated peripheral; setting `TIDE_SIMULATION` only labels the resulting telemetry and does not generate fake measurements or enable sensor emulation.

Expected output: a `device.status` message, followed by `imu.sample` JSON records at approximately 10 Hz. All samples have `source: "simulation"`. A stationary sensor with Z acceleration near +9.80665 m/s² should produce near-zero roll, pitch and controls. Changing gyro inputs alone does not change the current accelerometer-based tilt estimate.

The public `app.tinkered.ai` page does not expose a usable supported-board or library reference. This sketch is targeted at Arduino-compatible ESP32 + MPU6050 simulation; compatibility with that specific simulator still needs to be checked inside the user's project. If a compiler reports `Adafruit_MPU6050.h: No such file or directory`, add the library; that message does not indicate a wiring fault. A missing-sensor status instead indicates an I²C model/wiring/address problem.

## Physical ESP32 using Arduino IDE

Arduino IDE is an alternative to the existing PlatformIO workflow, not an additional requirement. Both compile our firmware using the Arduino framework.

1. Install [Arduino IDE](https://www.arduino.cc/en/software/).
2. Follow [Espressif's Arduino installation instructions](https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html). Add this stable Boards Manager URL in IDE settings:

   ```text
   https://espressif.github.io/arduino-esp32/package_esp32_index.json
   ```

3. Install **esp32 by Espressif Systems** in Boards Manager. Select **ESP32 Dev Module**, matching our generic WROOM-32 development board, and its USB serial port.
4. Install **Adafruit MPU6050** in Library Manager and accept the dependencies. Confirm **Adafruit Unified Sensor** and **Adafruit BusIO** are installed.
5. Open `sketch/sketch.ino`. Arduino requires the primary file to match its folder name; this export already uses `sketch/sketch.ino`.
6. Change `#define TIDE_SIMULATION 1` to **`#define TIDE_SIMULATION 0`** before uploading to real hardware.
7. Click Verify, then Upload. Open Serial Monitor at **115200 baud**. Close other serial monitors first.

The physical readings will be labeled `hardware`. This sketch uses the same 8° control deadzone, 35° full-scale control angle and accelerometer smoothing as the PlatformIO firmware. It does not yet implement the calibration workflow discussed in chat. No calibration accuracy is implied by simulator output.

## Maintaining and checking the export

The canonical firmware remains `firmware/tilt-controller/src/main.cpp` with `include/tilt.h`. Regenerate the standalone export after changing it:

```sh
npm run firmware:export
npm run firmware:export:check
npm run firmware:sketch:build
```

The final command uses PlatformIO to compile the actual `.ino` file, including sketch preprocessing, for an ESP32. It does not exercise the Tinkered simulator. Regeneration restores the default simulation label, so switch the flag again when uploading to hardware.
