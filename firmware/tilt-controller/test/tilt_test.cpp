#include <cassert>
#include <iostream>
#include "tilt.h"

bool near(float actual, float expected) { return std::fabs(actual - expected) < 0.01f; }

int main() {
  const auto level = tide::tiltFromAcceleration(0, 0, 9.80665f);
  assert(near(level.roll, 0) && near(level.pitch, 0));
  const auto roll = tide::tiltFromAcceleration(0, 4.903325f, 8.49281f);
  assert(near(roll.roll, 30) && near(roll.pitch, 0));
  const auto pitch = tide::tiltFromAcceleration(-4.903325f, 0, 8.49281f);
  assert(near(pitch.roll, 0) && near(pitch.pitch, 30));
  assert(near(tide::tiltFromAcceleration(0, -4.903325f, 8.49281f).roll, -30));
  assert(near(tide::tiltFromAcceleration(4.903325f, 0, 8.49281f).pitch, -30));
  assert(near(std::fabs(tide::tiltFromAcceleration(0, 0, -9.8f).roll), 180));
  assert(near(tide::controlFromDegrees(8), 0));
  assert(near(tide::controlFromDegrees(-8), 0));
  assert(near(tide::controlFromDegrees(21.5f), 0.5f));
  assert(near(tide::controlFromDegrees(-21.5f), -0.5f));
  assert(near(tide::controlFromDegrees(90), 1));
  assert(near(tide::controlFromDegrees(-90), -1));
  std::cout << "Tilt axes, deadzone, scaling and saturation passed.\n";
}
