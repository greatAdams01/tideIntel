# Validation record

5 December 2026 / identity system 1.0.

## Completed

- Generated all logo masters as SVG outline paths; no external fonts or images are needed to render the logos.
- Checked geometric drawing bounds for all 11 wordmark/descriptor SVGs and the compact icon: 12 checked, zero out-of-bounds marks. Corrected the compact icon clipping found during the first visual review.
- Created the 12-page vector PDF and rendered every page through Poppler for visual inspection.
- Calculated colour contrast from sRGB relative luminance. Ink/paper: 14.303:1; ink/yellow: 10.996:1; rust/paper: 5.648:1. Clay/paper: 3.598:1, restricted from normal small text.
- Checked the primary and small-size wordmarks, plus compact icons, at reduced output sizes. Minimum-size values remain provisional medium-specific limits rather than a physical reproduction guarantee.
- Generated transparent PNG logo exports, vector PDFs, compact PNG sizes and a multi-resolution ICO.
- Included original unmodified Manrope and Roboto Mono variable fonts with their full OFL notices.
- Separated synthetic map/product concepts from operational capability claims.

## Browser review

Final check passed at 1440 px desktop and 390 px mobile: no document overflow, missing local links, broken images or JavaScript errors; both bundled font families loaded. Desktop and mobile screenshots were visually inspected after the final spacing adjustment. Results are recorded in `browser-checks.json`.

Run `node scripts/check_brand.mjs` after rebuilding and packaging. It checks the local reference at 1440 px desktop and 390 px mobile, verifies font loading, detects broken images and missing local links, checks document overflow, captures screenshots and writes `browser-checks.json` on success. The JSON is the recorded result; do not infer browser success from this checklist alone.

## Production checks still open

- Confirm public display spelling: Tideintel in the selected visual direction, TideIntel in existing technical documentation.
- Review the vector lettering and claw geometry against the generated concept; they are constructed refinements, not a pixel-perfect trace.
- Print and test the equipment label on the actual device and label stock. Check abrasion, moisture, sunlight, small stipple and fine knockout details.
- Select the printer/paper profile, convert RGB masters to the requested colour space, add job-specific bleed and approve a physical proof. No CMYK or spot colour match is claimed.
- Check name/mark availability, domains and social handles. No trademark clearance or registration has been performed.
- Validate future implemented interfaces for accessibility, evidence workflows, location accuracy and actual field usability.

## Scope

This work adds brand assets, documentation and isolated build/check scripts. Firmware, telemetry and collector behaviour are unchanged. Runtime tests were not run for this visual/documentation change; the checks above cover the changed deliverables. Templates use outlined copy and static printable PDF forms. A full website, live application, PowerPoint deck and editable Word form are not included.
