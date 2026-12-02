#pragma once
#include <cstddef>
#include <cstdint>

namespace tide {
struct Vector3 { float x; float y; float z; };
struct ImuReading { Vector3 acceleration; Vector3 gyro; float temperature; };

// Small, fixed-profile I2C driver. Transport returns false for incomplete transfers.
// Register definitions: InvenSense MPU-6050 and MPU-6500 register maps.
// Profile: +/-8 g, +/-500 deg/s, ~20 Hz DLPF, 100 Hz internal sample rate.
template<class Transport>
class Mpu6xxx {
 public:
  explicit Mpu6xxx(Transport& transport) : bus_(transport) {}
  static bool supported(uint8_t id) { return id == 0x68 || id == 0x70; }
  const char* modelName() const { return chipId_ == 0x70 ? "MPU6500" : chipId_ == 0x68 ? "MPU6050" : "unknown"; }

  bool begin(uint8_t address, uint8_t expectedId) {
    ready_ = false;
    chipId_ = 0;
    if (!supported(expectedId)) return false;
    address_ = address;
    uint8_t actualId;
    if (!bus_.read(address_, 0x75, &actualId, 1) || actualId != expectedId) return false;
    if (!bus_.write(address_, 0x6B, 0x80)) return false;  // Device reset.
    bus_.waitMs(100);
    if (!bus_.read(address_, 0x75, &actualId, 1) || actualId != expectedId) return false;
    if (!setRegister(0x6B, 0x01) || !setRegister(0x6C, 0x00)  // Wake all axes, PLL clock.
        || !setRegister(0x1B, 0x08) || !setRegister(0x1C, 0x10)
        || !setRegister(0x1A, 0x04) || !setRegister(0x19, 0x09)) return false;
    // MPU6500 has a separate accelerometer filter register. On MPU6050 this
    // address is a different function and must not receive this configuration.
    if (expectedId == 0x70 && !setRegister(0x1D, 0x04)) return false;
    bus_.waitMs(100);  // Allow gyro and filters to settle after wake/configuration.
    chipId_ = expectedId;
    ready_ = true;
    return true;
  }

  bool read(ImuReading& output) {
    if (!ready_) return false;
    uint8_t bytes[14];
    if (!bus_.read(address_, 0x3B, bytes, sizeof(bytes))) return false;
    constexpr float accelScale = 9.80665f / 4096.0f;
    constexpr float gyroScale = 0.017453292519943295f / 65.5f;
    ImuReading next;
    next.acceleration = {signedWord(bytes) * accelScale, signedWord(bytes + 2) * accelScale,
                         signedWord(bytes + 4) * accelScale};
    const float rawTemperature = static_cast<float>(signedWord(bytes + 6));
    next.temperature = chipId_ == 0x70 ? rawTemperature / 333.87f + 21.0f
                                     : rawTemperature / 340.0f + 36.53f;
    next.gyro = {signedWord(bytes + 8) * gyroScale, signedWord(bytes + 10) * gyroScale,
                 signedWord(bytes + 12) * gyroScale};
    output = next;  // Failed transfers never publish partial or stale measurements.
    return true;
  }

 private:
  static int32_t signedWord(const uint8_t* bytes) {
    const uint32_t word = (static_cast<uint32_t>(bytes[0]) << 8) | bytes[1];
    return word < 0x8000 ? static_cast<int32_t>(word) : static_cast<int32_t>(word) - 65536;
  }
  bool setRegister(uint8_t reg, uint8_t value) {
    uint8_t readback;
    return bus_.write(address_, reg, value) && bus_.read(address_, reg, &readback, 1)
        && readback == value;
  }
  Transport& bus_;
  uint8_t address_ = 0;
  uint8_t chipId_ = 0;
  bool ready_ = false;
};
}  // namespace tide
