#!/bin/sh
set -eu
test_binary="$(mktemp "${TMPDIR:-/tmp}/tideintel-tilt.XXXXXX")"
trap 'rm -f "$test_binary"' EXIT
c++ -std=c++11 -Wall -Wextra -Werror -Ifirmware/tilt-controller/include firmware/tilt-controller/test/tilt_test.cpp -o "$test_binary"
"$test_binary"
c++ -std=c++11 -Wall -Wextra -Werror -Ifirmware/tilt-controller/include firmware/tilt-controller/test/mpu6xxx_test.cpp -o "$test_binary"
"$test_binary"
