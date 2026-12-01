#pragma once
#include <cmath>

namespace tide {
constexpr float kRadToDeg = 57.2957795131f;

struct Tilt { float roll; float pitch; };

// Acceleration includes gravity. Valid for a stationary or slowly tilted board.
inline Tilt tiltFromAcceleration(float x, float y, float z) {
  return {std::atan2(y, z) * kRadToDeg,
          std::atan2(-x, std::sqrt(y * y + z * z)) * kRadToDeg};
}

inline float controlFromDegrees(float degrees) {
  constexpr float deadzone = 8.0f;
  constexpr float fullScale = 35.0f;
  const float magnitude = std::fmin(1.0f, std::fmax(0.0f, std::fabs(degrees) - deadzone)
                                              / (fullScale - deadzone));
  return degrees < 0 ? -magnitude : magnitude;
}
}  // namespace tide
