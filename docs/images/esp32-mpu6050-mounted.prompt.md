# Breadboard-mounted wiring image prompts

The following prompts were used for built-in image-generation attempts using the supplied hardware photo as a reference. Both attempts were rejected because their wire endpoints did not match the intended breadboard holes. They are not the delivered wiring diagram.

The final `esp32-mpu6050-mounted.svg` and PNG export instead come from `scripts/build-wiring-diagram.mjs`, which draws contacts and jumper endpoints on one shared coordinate grid. Regenerate the SVG from the repository root with `node scripts/build-wiring-diagram.mjs`. The companion placement table defines the physical assembly coordinates.

## Initial prompt

Use case scientific-educational. Use the attached photograph ONLY as hardware and mounting reference. Create a NEW corrected, high-resolution portrait/landscape technical wiring illustration showing the SAME 30-pin ESP32-WROOM-32 development board and blue MPU6050 breakout BOTH INSERTED INTO THE SAME 30-row solderless breadboard. Not floating beside breadboard. White clean background, true overhead view, very large legible coordinates, realistic but clarity-first engineering illustration. Title: "TideIntel — Both boards on the breadboard". Subtitle: "Defined placement • USB connector at the bottom". This is a beginner assembly guide; exact hole placements and physical feasibility take priority over decorative detail.

DEFINITIVE GEOMETRY:
Breadboard is vertical with numbered rows 1 through 30 from top to bottom. Columns a b c d e to LEFT of central isolation trench; f g h i j to RIGHT. Each numbered row's a–e holes are connected; f–j holes are separately connected. Rails at far edges are UNUSED, gray them and label "Power rails unused". All ESP32 jumpers use terminal column j, NOT power rails.
ESP32 lower half mounted straddling center trench, USB pointing down and hanging off the bottom edge, antenna up. Its LEFT 15 header pins enter a16 through a30, RIGHT 15 header pins enter i16 through i30. PCB can cover columns a–i but column j MUST remain visibly exposed as an accessible hole beside every right pin. Need correct 15pins per side. Photo is the board reference. Do not substitute 38-pin board or put 3V3 at top.
EXACT RIGHT ESP32 PINS top to bottom:
i16 D23
i17 D22
i18 TX0
i19 RX0
i20 D21
i21 D19
i22 D18
i23 D5
i24 TX2
i25 RX2
i26 D4
i27 D2
i28 D15
i29 GND
i30 3V3.
Left pins top to bottom at a16..a30: EN, VP, VN, D34, D35, D32, D33, D25, D26, D27, D14, D12, D13, GND, VIN.
A 30pin board occupies rows16–30. Enlarge or simplify silkscreen so required D22/D21/GND/3V3 labels and coordinates unmistakable. Label header a16/i16 and a30/i30.
MPU6050 at upper right, component side up, its single 8pin header in column h rows2..9. Blue PCB extends right of h, leaving columns f and g exposed for wires. Exact sensor pin placements top to bottom:
h2 VCC
h3 GND
h4 SCL
h5 SDA
h6 XDA
h7 XCL
h8 AD0
h9 INT.
Clearly label header at h and accessible hole columns f,g. Rows10–15 empty separation between boards. Sensor in photo may look offset; illustration must implement DEFINED placement explicitly. All sensor pins must be in different numbered rows. Header pins are inserted and soldered; do not draw top-only loose unsoldered contacts.
USB DATA cable connects actual bottom ESP32 USB socket to off-page computer; label "USB to computer — connect after wiring".

EXACTLY FIVE JUMPER WIRES, and their endpoints must be visible in correct holes:
1 RED j30 → f2. Label "3V3 → VCC".
2 BLACK j29 → f3. Label "GND → GND".
3 YELLOW j17 → f4. Label "D22 / GPIO22 → SCL".
4 BLUE j20 → f5. Label "D21 / GPIO21 → SDA".
5 SHORT BLACK g3 → f8. Label "GND → AD0 (0x68)".
These are male-to-male jumper wires plugged into exposed holes, not clipped onto ESP32 PCB's upper solder joints. i30 and j30 connect within one right-side row; same for i29/j29, i17/j17, i20/j20. f2 connects h2, f3/g3 connect h3, f4 connects h4, f5 connects h5, f8 connects h8. Rails not used. Do NOT connect sensor VCC to a rail, USB VIN, or ground. Route long wires OUTSIDE/right of the ESP32 board body so no wire plug hides beneath ESP32; arch wires out of board area and return into sensor area f2..f5. Wire crossings without electrical connection should be drawn as clear overpasses. Never splice red and black wires. Unwired sensor pins XDA h6, XCL h7, INT h9 must be visibly labeled "leave unconnected".

Place a high-contrast exact placement table beside main image:
"Part | Pin(s) | Insert into"
"ESP32 | Left header | a16–a30"
"ESP32 | Right header | i16–i30"
"MPU6050 | VCC, GND, SCL, SDA | h2, h3, h4, h5"
"MPU6050 | XDA, XCL, AD0, INT | h6, h7, h8, h9"

Second table "Wire | From hole | To hole | Purpose":
"Red | j30 | f2 | 3V3 → VCC"
"Black | j29 | f3 | GND → GND"
"Yellow | j17 | f4 | GPIO22 → SCL"
"Blue | j20 | f5 | GPIO21 → SDA"
"Black | g3 | f8 | GND → AD0"

Small inset "A row is connected across f–j, not down a column" with five holes f3 g3 h3 i3 j3 linked horizontally; separate row4 not linked to row3; center trench isolation.
Notes:
"Unplug USB before placing boards or jumpers."
"Verify: D22 at i17, D21 at i20, GND at i29, 3V3 at i30."
"Coordinates apply only when mounted exactly as shown."
"Use the matching printed pin labels if your placement differs."
"Seat soldered headers into the breadboard; resting on top is not a connection."
"Use a 3.3 V-compatible MPU6050 breakout."

Do not depict all 30 rows with random extra numbers. Number rows exactly once per side increasing 1..30. Place coordinate tags j17,j20,j29,j30 and f2,f3,g3,f4,f5,f8 directly beside intended plug endpoints and match tables. No LED circuits, batteries, extra sensors or invented board pins. This replaces a previously inaccurate off-breadboard image. Electrical connectivity must match the explicit endpoints above.

## Endpoint correction

undefined

