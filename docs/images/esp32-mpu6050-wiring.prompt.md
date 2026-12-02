# Wiring image generation record

Superseded: the original AI wiring illustration was replaced with the coordinate-drawn breadboard-mounted diagram from `scripts/build-wiring-diagram.mjs`. The prompts below describe the earlier illustration, not the current PNG.

Generated with the built-in image generation tool. Final artifact: `esp32-mpu6050-wiring.png`.

## Initial prompt

Use case: scientific-educational. Create one very detailed, high-resolution landscape electronics assembly infographic, titled "TideIntel • ESP32 + MPU6050 Wiring". This must be a practical beginner-readable breadboard connection image matching existing firmware, with precise legible pin labels and traceable colored wires. White/off-white background, polished technical illustration, crisp realistic component textures, overhead view with slight component depth. Large main assembly occupying upper two thirds, connection table and explanatory insets below. No decorative circuitry.

MAIN ASSEMBLY: a typical black ESP32-WROOM-32 USB DEVELOPMENT BOARD at left, a white solderless breadboard in the middle/right, a blue GY-521 MPU6050 breakout with soldered male header on breadboard, and a USB DATA cable between a small laptop/computer icon and the development board's USB port. Label each part. Depict ESP32 beside breadboard, NOT mounted on it, with female jumper ends on its male pins so every needed connection remains accessible. Label the metallic radio module ESP32-WROOM-32. Clearly state "Typical development-board layout — follow your printed pin labels." Do not assume all WROOM carrier boards share a pin layout; distinguish GPIO numbers from physical header positions.

ACCURATE FIVE CONNECTIONS. Every wire must end in the correct labeled pin or a breadboard hole electrically joined to it, never touch chip packages. Use ample space and avoid wire crossings:
1 RED: ESP32 pin "3V3" to breadboard red + power rail; short red jumper from SAME continuous rail segment to MPU6050 "VCC".
2 BLACK: ESP32 pin "GND" to breadboard blue/black − ground rail; black jumper from SAME continuous rail segment to MPU6050 "GND".
3 BLUE: ESP32 "GPIO21 / SDA" to MPU6050 "SDA" signal row.
4 YELLOW: ESP32 "GPIO22 / SCL" to MPU6050 "SCL" signal row.
5 SHORT BLACK: MPU6050 "AD0" to same ground rail. Add callout "AD0 → GND selects address 0x68". AD0 uses numeral zero, not letter O.
Label both endpoints of all five connections, including power and ground. Use small circular numbered markers 1–5 on wires matching table. Red rail means 3.3 V, not 5 V. USB goes only into ESP32 USB connector; USB powers board and carries serial data to computer.

BREADBOARD PHYSICS: show central trench, column letters a b c d e / f g h i j and numbered rows. Each GY-521 header pin must occupy a DIFFERENT numbered row on ONE terminal strip, e.g. e10 VCC, e11 GND, e12 SCL, e13 SDA, e14 XDA, e15 XCL, e16 AD0, e17 INT, with matching jumpers in a second hole of that SAME row (e.g. a10 etc). Rotate module orientation as necessary so its single row of eight header pins runs vertically across different breadboard rows, with blue PCB extending over the trench/right portion and the corresponding left strip a–d holes unobstructed. Show exact MPU pin order VCC, GND, SCL, SDA, XDA, XCL, AD0, INT clearly adjacent to header. Mark XDA, XCL, INT with fine gray callouts "Leave unconnected". Do not show extra components, batteries, resistors, motors, or GPS. Each terminal strip row has only 5 connected holes; rows do not join across the center trench. Add a tiny inset "Breadboard connections" showing a–e holes on a SINGLE row electrically linked, a visible gap, f–j on same row linked separately; power rail runs along its own edge. Route all power taps within same half of rail; do not rely on split rails.

BOTTOM TABLE, exact text columns "ESP32" | "MPU6050" | "Wire":
"3V3" | "VCC" | "Red via + rail"
"GND" | "GND" | "Black via − rail"
"GPIO21" | "SDA" | "Blue"
"GPIO22" | "SCL" | "Yellow"
"GND" | "AD0" | "Black via − rail"

BOTTOM NOTES, concise and large enough to read:
"Wire with USB disconnected. Connect USB after checking all five connections."
"Use a breakout compatible with 3.3 V supply and 3.3 V I²C logic; check its specification."
"Sensor: I²C 0x68 • USB serial: 115200 baud • Firmware output: 10 Hz"
"Keep the sensor flat for the first test."
Make a small enlarged pin-detail inset for GPIO21, GPIO22, 3V3 and GND with line leaders to actual source pins. Wires must not terminate on an unlabeled unrelated GPIO or on VIN/5V. Prioritize faithful electrical connectivity over photo styling. No watermark.

## First correction

Edit this wiring infographic. Keep the title, table, notes, overall layout, devices, blue SDA GPIO21 and yellow SCL GPIO22 connections. Correct the erroneous physical power wiring in the main illustration. Exact electrical accuracy is mandatory.

TOP POWER RAIL has two rows: RED + is UPPER row of holes; BLUE − is LOWER row of holes. There must be TWO RED wire endpoints on UPPER RED + row, and THREE BLACK wire endpoints on LOWER BLUE − row, all on same continuous left-half rail segment:
- RED from ESP32 3V3 to TOP RED + row at far-left near x825.
- RED from TOP RED + row near x980 to MPU VCC row.
- BLACK from ESP32 GND (lower-right pin) travel around left of breadboard to TOP BLUE − row near x850.
- BLACK from TOP BLUE − row near x900 to MPU GND row.
- BLACK from TOP BLUE − row near x940 travel in its own clear lane down to MPU AD0 row, do not touch other wires or holes.
Leave BOTH bottom power rails entirely empty, no plugged-in wires. Remove existing black connection from ESP32 GND to bottom red + rail. Remove old black AD0-to-bottom red + rail. No red wire is allowed on blue − row. No black wire is allowed on red + row. Use distinct colored dots at the correct upper or lower rail holes. Clearly label + "3.3 V" and − "GND".
To reduce confusion, remove detailed row coordinates e10/e11 etc and all tiny breadboard row numbers from main diagram. Replace with simple plain-text VCC, GND, SCL, SDA, XDA, XCL, AD0, INT labels adjacent to eight sensor header pins. Keep eight distinct rows and same-row wire endpoints physically joined to corresponding header pins. XDA/XCL/INT remain unwired. Make all terminal strip jumpers land in same horizontal row as its respective sensor pin. Keep inset showing one breadboard row connectivity.
Correct laptop USB connection: cable must plug into actual small central USB port at BOTTOM CENTER of ESP32 board, not left edge beside EN button. No cable into pin headers.
Do not change pin labels from GPIO21 SDA, GPIO22 SCL, 3V3, GND, VCC, AD0. Main image should communicate exactly same five links as connection table. Realistic technical illustration with legible text.

## Final correction

Make ONE surgical correction to this wiring infographic. The red wire from MPU6050 VCC currently connects to the BLUE GROUND RAIL at the top of the breadboard, at image coordinate approximately (1094,203) in this 1536x1024 image. This is wrong. Move ONLY the UPPER ENDPOINT of that VCC red wire and its top elbow UP to the RED POSITIVE RAIL at coordinate approximately (1094,174), the UPPER row of rail holes directly below the red horizontal line. The red VCC wire must originate from an upper-row hole at y174, then bend down to VCC just as before. Erase the old red endpoint at y203 and restore the empty hole and blue ground-rail line there. The final red wire from ESP32 3V3 at x824,y174 and final red wire to VCC at x1094,y174 must both be attached to the SAME UPPER row. All THREE black ground wire endpoints must remain in the LOWER blue row at y203. Do not change any other wire, label, board, table or note. Preserve the whole layout exactly. Electrical invariant: no red wire touches the blue ground rail.

