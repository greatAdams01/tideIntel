#include <Arduino.h>
#include <Wire.h>
#include "tilt.h"
#include "mpu6xxx.h"

namespace {
constexpr uint32_t kSampleIntervalMs = 100;
constexpr uint32_t kRetryIntervalMs = 2000;
struct I2cTransport {
  bool write(uint8_t target, uint8_t reg, uint8_t value) {
    Wire.beginTransmission(target);
    Wire.write(reg);
    Wire.write(value);
    return Wire.endTransmission() == 0;
  }
  bool read(uint8_t target, uint8_t reg, uint8_t* bytes, size_t length) {
    Wire.beginTransmission(target);
    Wire.write(reg);
    if (Wire.endTransmission(false) != 0 || Wire.requestFrom(target, length, true) != length) return false;
    for (size_t i = 0; i < length; ++i) {
      if (!Wire.available()) return false;
      bytes[i] = static_cast<uint8_t>(Wire.read());
    }
    return true;
  }
  void waitMs(uint32_t duration) { delay(duration); }
};
I2cTransport transport;
tide::Mpu6xxx<I2cTransport> mpu(transport);
uint8_t address = 0x68;
bool ready = false;
bool filterReady = false;
uint32_t lastSample = 0;
uint32_t lastRetry = 0;
uint32_t sequence = 0;
float filteredX = 0, filteredY = 0, filteredZ = 0;
char deviceId[32];

void status(const char* message) {
  Serial.printf("{\"type\":\"device.status\",\"message\":\"%s\"}\n", message);
}

bool present(uint8_t candidate) {
  Wire.beginTransmission(candidate);
  return Wire.endTransmission() == 0;
}

bool connectSensor() {
  constexpr uint8_t candidates[] = {0x68, 0x69};
  bool acknowledged = false;
  for (const uint8_t candidate : candidates) {
    Wire.beginTransmission(candidate);
    const uint8_t probeCode = Wire.endTransmission();
    Serial.printf("{\"type\":\"device.status\",\"message\":\"I2C address probe\","
                  "\"i2cAddress\":\"0x%02X\",\"probeCode\":%u}\n", candidate, probeCode);
    if (probeCode != 0) continue;
    acknowledged = true;

    // Separate electrical acknowledgement from sensor identity/driver support.
    uint8_t chipId;
    if (!transport.read(candidate, 0x75, &chipId, 1)) {
      status("I2C device acknowledged but chip ID read failed; check bus connections");
      continue;
    }
    Serial.printf("{\"type\":\"device.status\",\"message\":\"I2C chip identity\","
                  "\"i2cAddress\":\"0x%02X\",\"whoAmI\":\"0x%02X\","
                  "\"supportedWhoAmI\":[\"0x68\",\"0x70\"]}\n", candidate, chipId);
    if (!tide::Mpu6xxx<I2cTransport>::supported(chipId)) {
      status("Unexpected chip ID; confirm the sensor model before changing drivers");
      continue;
    }
    status("Supported MPU identity matched; initializing driver");
    if (mpu.begin(candidate, chipId)) {
      address = candidate;
      filterReady = false;
      Serial.printf("{\"type\":\"device.status\",\"message\":\"%s ready; reporting at 10 Hz\","
                    "\"sensorModel\":\"%s\"}\n", mpu.modelName(), mpu.modelName());
      return true;
    }
  }
  if (acknowledged) {
    status("I2C device responded but MPU initialization failed; see diagnostics; retrying");
  } else {
    status("No I2C ACK at 0x68 or 0x69; check sensor power, ground, SDA and SCL; retrying");
  }
  return false;
}

}  // namespace

void setup() {
  Serial.begin(115200);
  delay(300);
  // Full factory MAC provides a repeatable identifier without Wi-Fi provisioning.
  const uint64_t mac = ESP.getEfuseMac();
  snprintf(deviceId, sizeof(deviceId), "esp32-%04x%08lx",
           static_cast<unsigned>((mac >> 32) & 0xffff), static_cast<unsigned long>(mac & 0xffffffff));
  if (!Wire.begin(TIDE_SDA_PIN, TIDE_SCL_PIN, 100000)) {
    status("I2C initialization failed; check configured pins and reset");
    while (true) delay(1000);
  }
  Wire.setTimeOut(50);
  Serial.printf("{\"type\":\"device.status\",\"message\":\"I2C diagnostics enabled\","
                "\"sdaPin\":%d,\"sclPin\":%d,\"busHz\":100000}\n", TIDE_SDA_PIN, TIDE_SCL_PIN);
  ready = connectSensor();
  lastRetry = millis();
}

void loop() {
  const uint32_t now = millis();
  if (!ready) {
    if (static_cast<uint32_t>(now - lastRetry) >= kRetryIntervalMs) {
      ready = connectSensor();
      lastRetry = millis();
    }
    delay(1);
    return;
  }
  if (static_cast<uint32_t>(now - lastSample) < kSampleIntervalMs) { delay(1); return; }
  lastSample = now;
  tide::ImuReading reading;
  if (!present(address) || !mpu.read(reading)) {
    status("Sensor read failed; measurements paused until reconnect");
    ready = false;
    lastRetry = millis();
    return;
  }

  const float x = reading.acceleration.x;
  const float y = reading.acceleration.y;
  const float z = reading.acceleration.z;
  if (!filterReady) {
    filteredX = x; filteredY = y; filteredZ = z; filterReady = true;
  } else {
    constexpr float alpha = 0.25f;
    filteredX += alpha * (x - filteredX);
    filteredY += alpha * (y - filteredY);
    filteredZ += alpha * (z - filteredZ);
  }
  const auto tilt = tide::tiltFromAcceleration(filteredX, filteredY, filteredZ);
  Serial.printf(
    "{\"schemaVersion\":1,\"type\":\"imu.sample\",\"source\":\"hardware\","
    "\"deviceId\":\"%s\",\"seq\":%lu,\"uptimeMs\":%lu,\"sensorModel\":\"%s\","
    "\"accelMps2\":{\"x\":%.5f,\"y\":%.5f,\"z\":%.5f},"
    "\"gyroRadps\":{\"x\":%.5f,\"y\":%.5f,\"z\":%.5f},\"temperatureC\":%.2f,"
    "\"tiltDeg\":{\"roll\":%.3f,\"pitch\":%.3f},"
    "\"controls\":{\"steer\":%.4f,\"throttle\":%.4f}}\n",
    deviceId, static_cast<unsigned long>(sequence++), static_cast<unsigned long>(now), mpu.modelName(),
    x, y, z, reading.gyro.x, reading.gyro.y, reading.gyro.z, reading.temperature,
    tilt.roll, tilt.pitch, tide::controlFromDegrees(tilt.roll), tide::controlFromDegrees(-tilt.pitch));
}
