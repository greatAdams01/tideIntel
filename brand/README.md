# Tideintel identity system

Version 1.0 / 5 December 2026 / implemented working standard.

This kit develops the approved **Field Intelligence** direction: ink, signal yellow, warm paper, crab back-shell mottling, branching creek graphics, and two crab-claw dots within the wordmark. It is a vector refinement of the generated concept, not an automatic trace. No full crab emblem, unrelated seashell icon, or detached claw badge is part of the system.

## Start here

- Open `index.html` for the local brand reference and downloadable assets.
- Read `../output/pdf/Tideintel-Brand-Guidelines-v1.pdf` for the 12-page visual guide.
- Read `guidelines.md` for the searchable text standard and implementation rules.
- Use `assets/logos/` for outlined SVG, transparent PNG and vector PDF logos.
- Use `assets/patterns/` for transparent crab carapace motifs and creek graphics.
- Use `templates/` for field observation, equipment, presentation, social and product concepts.
- Use `tokens.css` and `tokens.json` for colour, spacing and typography values.
- Read `validation.md` for checks performed and remaining external work.

## Display name

**Tideintel** matches the artwork selected in this conversation and preserves both lowercase i letters for claw tittles. The technical project remains `TideIntel` / `tideintel` where already established. This working convention is recorded rather than silently renaming the repository or product code. Confirm the public spelling before launch.

## Editing

SVG logos contain outline paths and require no installed font. The editable source of truth is `../scripts/build_brand.py`; template typography is also outlined for portable rendering. Change copy in the builder and rebuild, or edit vector paths in a design application. These are not PowerPoint or live document templates.

Original variable fonts and their licences are in `fonts/`. Install them for new layouts. Supporting type is Manrope; records and metadata use Roboto Mono. The logo has custom claw geometry and should never be recreated by typing the name in a font.

## Rebuild

Python 3.12 with `fonttools`, `reportlab`, `svglib` and `Pillow`; Node.js with `sharp`. Dependency versions used are recorded in `requirements-build.txt`. The script supports a temporary `/tmp/tideintel-brand-deps` dependency directory; normal installed packages also work. No project runtime dependencies were added.

```sh
python3 scripts/build_brand.py
node scripts/export_brand.mjs
```

The Node exporter uses an installed `sharp`, or `TIDEINTEL_NODE_MODULES` pointing to a directory containing it. It creates PNG exports and a deterministic file manifest. Build the ZIP with `python3 scripts/package_brand.py` after checking the results.

## Provenance and limits

The original concept previews remain in `../output/branding/`. This kit contains newly constructed paths, patterns and layouts. Manrope and Roboto Mono are distributed with their SIL OFL 1.1 notices. Font sources and accessibility references are in `sources.md`.

The map application uses synthetic geometry and records. Brand assets do not establish mapping accuracy, product readiness or evidence verification. Print masters are RGB; printer-specific colour conversion, substrate proofing and final bleed are still required. Name, trademark, domain and social-handle clearance have not been completed.
