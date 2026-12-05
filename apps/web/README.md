# Tideintel website

A dependency-free website built from the approved particle-field design. It introduces Tideintel, its planned mapping and incident workflows, data principles, and current development milestones. The operational mapping product remains in development.

```sh
npm run dev:web
npm run check:web
npm run build:web
```

Open http://127.0.0.1:4173. Change the port with `PORT` if needed.

## Design decisions

- Navbar uses the single crab-pincer shape taken from the wordmark's i dots, with an accessible Tideintel home label. The full name remains in the footer.
- Main headings use Manrope 400; supporting headings 500. This is deliberately lighter than the initial raster concepts.
- The sandy field is painted with Canvas 2D. Seeded particles form an abstract branching creek study with irregular carapace-like mottling. A continuous yellow main channel, smaller tributaries, pale separating banks and downstream-moving highlights make the waterway clearly visible.
- Particles slowly assemble, drift in place, and respond softly to a pointer. They settle back when the pointer leaves.
- A visible pause control freezes the field. System reduced-motion preference produces a static composition and disables the animation control. Off-screen and background-tab animation stops automatically.
- Mobile navigation works with touch and keyboard; Escape closes it. Page content and anchor links remain functional without animation. An SVG fallback remains if canvas is unavailable.
- Font files are local and bundled with their original SIL OFL notices. There are no remote analytics, assets, APIs or form submissions.

The motion is an abstract visual metaphor. Shapes are not real waterways, bathymetry, coordinates or navigational guidance. Current prototype capability is stated in the expandable "Where we are today" section.

## Build and hosting

`build.mjs` copies static deployment files into `dist/`. The tracked `.openai/hosting.json` binds this source to the Tideintel Site. Deployment uses an isolated ignored checkout at `.cache/sites/tideintel/`, avoiding changes to the main repository's Git history. Source includes no secrets or external analytics. Domain metadata points at the registered Site origin; update it if a custom domain is configured.

The original prototype command remains available through `apps/web-prototype/server.mjs`, which delegates to this website. Product forms, accounts and live maps are not advertised as available. No invented contact address or nonfunctional signup form is included.

The static output includes locally hosted fonts, social sharing artwork, robots.txt and response header declarations. The Node server is a local development tool, not a production server.

## Validation

Website promotion checks: static build and all resource/anchor checks pass; the five existing telemetry/collector tests pass. The expanded page was reviewed at 1200 px desktop and 445 px mobile with no horizontal overflow, broken images or browser error logs. The visible yellow channel and tributaries were inspected on desktop, roadmap links navigate correctly, and FAQ disclosure opens correctly. CI now includes website checks and the static build.

Checked in the in-app browser on 5 December 2026:

- The animated scene produced different visible frames. Pausing produced identical frames; resuming restored animation.
- At 445 px mobile and 1200 px desktop, document width matched viewport width with no horizontal overflow.
- The computed main heading weight was 400. The navbar contained the standalone claw and no full-name wordmark.
- The mobile menu opened, and Escape closed it and returned focus to the menu button.
- Section links navigated to the intended page anchors; the home mark returned to the top.
- No browser error logs were recorded. HTML returned HTTP 200; both JavaScript files passed Node syntax checks.
- Reduced-motion handling and the SVG fallback were reviewed in source; OS reduced-motion emulation and a non-canvas browser were not exercised.
