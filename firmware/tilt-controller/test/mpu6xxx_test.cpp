#include <array>
#include <cassert>
#include <cmath>
#include <cstring>
#include <iostream>
#include <vector>
#include "mpu6xxx.h"

struct FakeBus {
  std::array<uint8_t, 128> regs{};
  std::vector<uint8_t> written;
  uint8_t target;
  bool failBurst = false;
  bool failWrite = false;
  bool corruptReadback = false;
  explicit FakeBus(uint8_t id, uint8_t address = 0x68) : target(address) { regs[0x75] = id; }
  bool read(uint8_t address, uint8_t reg, uint8_t* data, size_t length) {
    if (address != target || (reg == 0x3B && failBurst)) return false;
    std::memcpy(data, regs.data() + reg, length);
    if (corruptReadback && reg == 0x1B) data[0] ^= 1;
    return true;
  }
  bool write(uint8_t address, uint8_t reg, uint8_t value) {
    if (address != target || failWrite) return false;
    written.push_back(reg);
    if (reg == 0x6B && value == 0x80) {
      const uint8_t id = regs[0x75]; regs.fill(0); regs[0x75] = id;
    } else regs[reg] = value;
    return true;
  }
  void waitMs(uint32_t) {}
  void word(uint8_t reg, int value) {
    const uint16_t bits = static_cast<uint16_t>(value);
    regs[reg] = bits >> 8; regs[reg + 1] = bits & 0xff;
  }
};
bool near(float a, float b) { return std::fabs(a - b) < 0.002f; }

int main() {
  for (const uint8_t id : {0x68, 0x70}) {
    FakeBus bus(id, 0x69);
    tide::Mpu6xxx<FakeBus> sensor(bus);
    tide::ImuReading reading;
    assert(!sensor.read(reading));
    assert(sensor.begin(0x69, id));
    assert(std::strcmp(sensor.modelName(), id == 0x70 ? "MPU6500" : "MPU6050") == 0);
    assert(bus.regs[0x1C] == 0x10 && bus.regs[0x1B] == 0x08);
    bool accelFilterWritten = false;
    for (auto reg : bus.written) if (reg == 0x1D) accelFilterWritten = true;
    assert(accelFilterWritten == (id == 0x70));
    // Known signed bytes exercise axis order, gravity and SI unit conversion.
    bus.word(0x3B, 4096); bus.word(0x3D, -4096); bus.word(0x3F, -32768);
    bus.word(0x41, 0); bus.word(0x43, 655); bus.word(0x45, -655); bus.word(0x47, 32767);
    assert(sensor.read(reading));
    assert(near(reading.acceleration.x, 9.80665f));
    assert(near(reading.acceleration.y, -9.80665f));
    assert(near(reading.acceleration.z, -8.0f * 9.80665f));
    assert(near(reading.gyro.x, 0.174532925f) && near(reading.gyro.y, -0.174532925f));
    assert(near(reading.gyro.z, 32767.0f / 65.5f * 0.01745329252f));
    assert(near(reading.temperature, id == 0x70 ? 21.0f : 36.53f));
    bus.word(0x41, -3400);
    assert(sensor.read(reading));
    assert(near(reading.temperature, id == 0x70 ? 21.0f - 3400.0f / 333.87f : 26.53f));
    const auto previous = reading;
    bus.failBurst = true;
    assert(!sensor.read(reading));
    assert(reading.acceleration.x == previous.acceleration.x && reading.temperature == previous.temperature);
    bus.failBurst = false;
    bus.failWrite = true;
    assert(!sensor.begin(0x69, id));
    assert(!sensor.read(reading));
  }
  FakeBus unknown(0x71);
  tide::Mpu6xxx<FakeBus> unsupported(unknown);
  assert(!unsupported.begin(0x68, 0x71) && unknown.written.empty());
  assert(!unsupported.begin(0x68, 0x70));  // Live identity disagrees with requested model.
  FakeBus badConfig(0x70);
  badConfig.corruptReadback = true;
  tide::Mpu6xxx<FakeBus> badSensor(badConfig);
  assert(!badSensor.begin(0x68, 0x70));
  std::cout << "MPU6050/6500 identity, configuration, signed SI conversion, temperature and transfer failures passed.\n";
}
