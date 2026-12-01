#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>
#include "tilt.h"

namespace {
constexpr uint32_t kSampleIntervalMs = 100;
constexpr uint32_t kRetryIntervalMs = 2000;
Adafruit_MPU6050 mpu;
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
  for (const uint8_t candidate : candidates) {
    if (present(candidate) && mpu.begin(candidate, &Wire)) {
      address = candidate;
      mpu.setAccelerometerRange(MPU6050_RANGE_8_G);
      mpu.setGyroRange(MPU6050_RANGE_500_DEG);
      mpu.setFilterBandwidth(MPU6050_BAND_21_HZ);
      filterReady = false;
      status("MPU6050 ready; reporting at 10 Hz");
      return true;
    }
  }
  status("MPU6050 missing; check power, ground, SDA and SCL; retrying");
  return false;
}

bool finiteReadings(const sensors_event_t& a, const sensors_event_t& g, const sensors_event_t& t) {
  return std::isfinite(a.acceleration.x) && std::isfinite(a.acceleration.y)
      && std::isfinite(a.acceleration.z) && std::isfinite(g.gyro.x)
      && std::isfinite(g.gyro.y) && std::isfinite(g.gyro.z) && std::isfinite(t.temperature);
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
  sensors_event_t acceleration, gyro, temperature;
  if (!present(address) || !mpu.getEvent(&acceleration, &gyro, &temperature)
      || !finiteReadings(acceleration, gyro, temperature)) {
    status("Sensor read failed; measurements paused until reconnect");
    ready = false;
    lastRetry = millis();
    return;
  }

  const float x = acceleration.acceleration.x;
  const float y = acceleration.acceleration.y;
  const float z = acceleration.acceleration.z;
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
    "\"deviceId\":\"%s\",\"seq\":%lu,\"uptimeMs\":%lu,"
    "\"accelMps2\":{\"x\":%.5f,\"y\":%.5f,\"z\":%.5f},"
    "\"gyroRadps\":{\"x\":%.5f,\"y\":%.5f,\"z\":%.5f},\"temperatureC\":%.2f,"
    "\"tiltDeg\":{\"roll\":%.3f,\"pitch\":%.3f},"
    "\"controls\":{\"steer\":%.4f,\"throttle\":%.4f}}\n",
    deviceId, static_cast<unsigned long>(sequence++), static_cast<unsigned long>(now),
    x, y, z, gyro.gyro.x, gyro.gyro.y, gyro.gyro.z, temperature.temperature,
    tilt.roll, tilt.pitch, tide::controlFromDegrees(tilt.roll), tide::controlFromDegrees(-tilt.pitch));
}
