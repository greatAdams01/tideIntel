# Telemetry v1

The serial transport is newline-delimited JSON at 115200 baud. Firmware emits `imu.sample` measurements and `device.status` diagnostics. `packages/telemetry/src/index.js` is the application validator. Firmware constructs the same fields explicitly; a change to field names or units must update both sides and the schema version.

Example level sample:

```json
{
  "schemaVersion": 1,
  "type": "imu.sample",
  "source": "hardware",
  "deviceId": "esp32-aabbccddeeff",
  "seq": 0,
  "uptimeMs": 1000,
  "accelMps2": { "x": 0, "y": 0, "z": 9.80665 },
  "gyroRadps": { "x": 0, "y": 0, "z": 0 },
  "temperatureC": 25,
  "tiltDeg": { "roll": 0, "pitch": 0 },
  "controls": { "steer": 0, "throttle": 0 }
}
```

| Field | Meaning |
| --- | --- |
| `schemaVersion` | Exactly `1`; reject unsupported versions |
| `type` | `imu.sample` |
| `source` | `hardware` or `simulation`; simulations remain identifiable in stored data |
| `deviceId` | Stable identifier from the ESP32 factory MAC; simulator uses `simulated-controller` |
| `seq` | Unsigned 32-bit emitted sample counter; resets on reboot, wraps at 2³² |
| `uptimeMs` | Unsigned 32-bit milliseconds since device boot; wraps after about 49.7 days; not UTC |
| `accelMps2` | Raw X/Y/Z acceleration in m/s², including gravity |
| `gyroRadps` | Raw X/Y/Z angular velocity in radians/second; no bias calibration |
| `temperatureC` | Sensor die temperature in degrees Celsius |
| `sensorModel` | Optional model metadata; firmware emits `MPU6050` or `MPU6500` based on its supported chip ID. Synthetic fixtures may omit it. |
| `tiltDeg` | Roll [-180, 180] and pitch [-90, 90] in degrees from filtered acceleration |
| `controls` | Steering and throttle in [-1, 1]; suggestions for a future simulation |

`roll = atan2(ay, az)` and `pitch = atan2(-ax, sqrt(ay² + az²))`, converted to degrees. Firmware smooths each acceleration axis with EMA alpha 0.25 at the nominal 10 Hz rate before estimating tilt. Positive roll maps to steering and negative pitch to throttle. Control magnitude is zero through 8°, then scales linearly to one at 35° and clamps there.

These are gravity-based tilt estimates, not full orientation or heading. There is no GPS position or synchronized capture timestamp. The collector wraps each sample as `{ "receivedAt": "<host UTC ISO timestamp>", "sample": { ... } }`. Receipt time can differ from the actual measurement time. A device ID plus sequence is not globally unique across reboots; session identities and reliable delivery are future work.

The collector validates required fields and numeric ranges before appending. Status messages and non-JSON boot chatter are not stored as samples. Sensor errors pause firmware measurements until reconnect; they are never encoded as zero-valued readings. The local driver validates supported identity, configuration readback and complete register transfers. These checks cannot guarantee measurement accuracy or detect every possible bus corruption; physical validation remains necessary for field deployment.
