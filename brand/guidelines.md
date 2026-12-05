# Tideintel brand guidelines

## 1. Foundation

**Purpose:** Make waterway knowledge more useful for local navigation and response.

**Positioning:** Waterway intelligence for better maps, field observations, and incident records. The Niger Delta is our starting point, with a wider ambition to serve waterways and the communities that depend on them.

**Brand promise:** Clearer knowledge for decisions on the water.

**Tagline:** Every observation counts.

**Category descriptor:** Waterway intelligence.

Personality: observant, grounded, capable and approachable. Specific local knowledge should remain visible as the product grows. Nature informs the identity through creek structures and crab back-shell markings.

Current capability is a motion/tilt prototype and local telemetry tools. Do not describe mapping, incident management, GPS routes or live navigation as operational before those milestones are validated.

## 2. Name and wordmark

Use **Tideintel** in the visual identity. Both i letters are lowercase and carry claw-shaped tittles. Existing technical naming may remain TideIntel. Public spelling is a working decision to confirm before launch.

The first claw follows the lettering colour; the second is signal yellow. Both become the same colour as the lettering in monochrome variants. Each claw is a simple asymmetric pincer, with a broad open notch rather than fine teeth. The standalone crab mascot and detached claw from earlier explorations are retired.

Use supplied outline files. Do not type a replacement logo, stretch the lettering, move the claws, close their notches, add a full crab, add effects or place the mark on a busy pattern. Retain a visible gap between the i stems and the claws.

Clear space: one claw height on all four sides of the visible logo. Artboard padding alone is not the full clearance requirement. The descriptor belongs below the wordmark, never inside it.

Variants:

| Variant | Use |
| --- | --- |
| Primary | Ink lettering, first claw ink, second yellow; paper or white background |
| Reverse | Paper lettering, first claw paper, second yellow; ink background |
| Mono | Entire mark ink; one-colour documents, stamps, restricted reproduction |
| Reverse mono | Entire mark paper; single light ink on dark surface |
| Small-size | Wider claw openings; 120-159 px visible mark width |
| Descriptor lockup | New audiences where category context is useful |
| Compact T + claw | App/avatar/favicon or spaces too narrow for the full wordmark |

Provisional minimums: primary 160 px / 30 mm; small-size 120 px / 24 mm; compact 16 px / 6 mm. These refer to visible marks, excluding artboard padding. The compact mark is an initial from the wordmark with a claw accent, not a crab mascot. Do not reduce a full wordmark to favicon size. Optical review and physical proofs are required for a particular production process.

## 3. Colour

| Token | HEX | Role |
| --- | --- | --- |
| Ink | `#181D22` | Primary text, wordmark, dark surfaces |
| Field paper | `#F2EBDD` | Main background, reverse lettering |
| Signal yellow | `#FFC907` | Second claw, selection, emphasis, creek motif |
| Carapace clay | `#BD6044` | Decorative shell markings and observation dots |
| Text rust | `#96432B` | Dark warm text and meaningful warm indicators on paper |
| Muted | `#555B5C` | Supporting text on paper |
| Line | `#C8C0B2` | Decorative separators; not a sole input boundary |
| White | `#FFFFFF` | Cards and print alternatives |

Use paper and ink for most of a layout, then yellow for deliberate emphasis. Clay is a decorative accent and fails normal-text AA on paper; use text rust for small warm text. See `contrast-report.json` for unrounded calculations and pass/fail results. Body text must meet at least 4.5:1; large text at least 3:1. Labels and controls need their own checks at the actual size. Brand-logo exemptions do not exempt product text.

Do not give colour sole responsibility for a route, warning or evidence state. Pair states with explicit labels, icons or line styles. Yellow is used for selection in the concept UI; do not make every yellow element a warning.

All master assets are sRGB. Do not treat generic CMYK conversions as approved print specifications. Ask the printer to convert with the selected press/paper ICC profile and proof the yellow, clay and fine stipple on real stock. Provide required bleed outside the artwork trim. Transparent SVGs have no background rectangle; reverse artwork needs a dark surface.

## 4. Typography and layout

Manrope is the primary family: 800 display, 600 heading/action, 400 body. Roboto Mono 400 is for record IDs, timestamps, units, measurement labels and short metadata. Both font files and OFL notices are included. Claw dots appear only in the logo, never in normal text.

Digital scale: display 48-80 px, headings 28-36 px, body 16-20 px, metadata 12-14 px. Body line-height 1.5. Avoid long all-cap paragraphs. Use sentence case for most product text and uppercase mono only for short labels. Align numeric columns and include measurement units.

Spacing: 4, 8, 12, 16, 24, 32, 48, 64 px. Use a 12-column desktop / 4-column mobile grid. Digital page margins start at 24 px on small screens and 48-64 px on large screens. Cards use modest 8-12 px radii; avoid decorative capsules around every item. Meaningful focus/input boundaries use ink or text rust, not the light separator token alone.

## 5. Graphic language

**Carapace:** Irregular granular stipple and lobed mottling inspired specifically by the dorsal/back shell of a crab. The supplied pattern is a designed abstraction, not a scientific illustration of a named species. No fan shells, spirals, conches, scallops, fish scales or turtle plates. No crab body outline is necessary.

Patterns are transparent, independently editable SVGs. Crop them as edge accents or occasional specimen panels. Keep pattern clear of text, functional map geometry and measurement labels. Avoid wallpapering a report; one main motif per layout is sufficient. Treat tile seams optically if repeating at large scale; crops are the preferred application.

**Creek graphics:** Branching paths provide structure and movement. They are decorative in brand material. Use actual verified geometry in product maps and distinguish all synthetic examples. Do not invent coordinates or evidence to decorate a design.

**Observation marks:** Dots, brackets, ticks and dashed lines suggest field recording. In product UI, each has a defined meaning; decorative marks never imply an actual observation or measurement.

Photography should show real places and field activity with appropriate consent and context. Do not stage unsafe fieldwork or misrepresent an unrelated location as the Niger Delta. No photography assets are included in this kit.

## 6. Voice and evidence

Write plainly. Say what was observed, when and by whom or by what source. Separate report, review and field verification. Avoid unsupported claims such as "safe route", "complete coverage", "real-time intelligence" or "verified" without evidence.

Example: "Obstruction reported near the landing point. Location not yet field verified."

Example: "Motion samples recorded locally. Physical measurement validation is pending."

The product-concept labels Unverified, Reviewed and Field verified are proposed evidence states, not implemented workflow claims. Define who can change them and what evidence each needs before product development.

## 7. Applications

- Field observation: A4 landscape blank record template. Fields include time zone, source/accuracy, observation and report status. Keep personal details separate from shared incident records.
- Equipment label: nominal 90 x 42 mm trim, dark background, large asset ID and shell texture; no fake functional QR code.
- Presentation cover: 1600 x 900 SVG, 16:9. Replace title, presenter and date in source.
- Social announcement: 1080 x 1080 SVG/PNG with brand tagline and category.
- Map interface: synthetic desktop and mobile concepts for testing brand restraint, selected states and evidence labels. Not operational navigation screens.

SVG templates use outlined display text for portability. Edit copy through `scripts/build_brand.py` or redraw text with the included fonts in a vector editor. PDF forms are static printable templates; they are not interactive AcroForms. SVG and PNG presentation assets are not a PowerPoint deck.

## 8. Release gates

Completed in this implementation: vector refinement, logo variants, small-size option, compact mark, palette/contrast calculations, font packaging, graphic assets, five application templates, source builder and documentation.

Before launch: confirm public capitalisation, review the new vector wordmark, test field-label durability and print reproduction, conduct appropriate name/mark clearance, check domain and social handles, and validate accessibility on the implemented product. These external and physical checks are not represented as complete.
