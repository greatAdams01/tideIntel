# Tideintel website

A Vite-powered website built with vanilla JavaScript from the approved particle-field design. It introduces Tideintel, its planned mapping and incident workflows, data principles, and current development milestones. The operational mapping product remains in development.

```sh
npm run dev:web
npm run check:web
npm run build:web
npm run preview --workspace @tideintel/web
```

Open http://127.0.0.1:4173 for Vite development with hot updates. Vite production preview runs at http://127.0.0.1:4174. Open these server URLs rather than opening `index.html` directly from the filesystem.

## Design decisions

- Navbar uses the single crab-pincer shape taken from the wordmark's i dots, with an accessible Tideintel home label. The full name remains in the footer.
- Main headings use Manrope 400; supporting headings 500. This is deliberately lighter than the initial raster concepts.
- The sandy field is painted with Canvas 2D. `creek.js` creates a connected, root-like creek network: a curved main channel, eight asymmetric branching limbs, and progressively finer tapering channels. This follows the branching structures in the mobile mockups. Seeded sand particles move around the channels, with current flecks along the network.
- A transparent crab dorsal-carapace pattern drawn from the mobile reference appears prominently in the dark vision section, an observation-style specimen beside Our work, the Why this matters section, and the footer. It contains shell surface markings, not a crab mascot or a different kind of seashell.
- Particles slowly assemble, drift in place, and respond softly to a pointer. They settle back when the pointer leaves.
- Three interactive signal nodes turn the creek illustration into an intelligence concept: motion sensing, location context and a field observation. Hover or focus reveals a small contextual card; clicking or tapping pins it. Escape, the close button or an outside click dismisses it. Selection highlights the channel leading to that observation. The examples are labelled, never presented as live sensor data, and the card stays within the field and viewport on small screens.
- A visible pause control freezes the field. System reduced-motion preference produces a static composition and disables the animation control. Off-screen and background-tab animation stops automatically.
- Mobile navigation works with touch and keyboard; Escape closes it. Page content and anchor links remain functional without animation. An SVG fallback remains if canvas is unavailable.
- Font files are local and bundled with their original SIL OFL notices. There are no remote analytics, assets, APIs or form submissions.

The motion is an abstract visual metaphor. Shapes are not real waterways, bathymetry, coordinates or navigational guidance. Current prototype capability is stated in the expandable "Where we are today" section.

## Local development and build

`build.mjs` invokes the Vite production build, bundling modules and CSS into `dist/`. Fonts, static fallback art, social artwork and static response files live under `public/`; `main.js` imports the page styles and creek geometry. Development is local only. No hosting integration, hosting project manifest, deployment command, or hosted canonical URL is required or included. Do not publish this site to Sites.

The original prototype command remains available through `apps/web-prototype/server.mjs`, which delegates to this website. Product forms, accounts and live maps are not advertised as available. No invented contact address or nonfunctional signup form is included.

The static output includes locally hosted fonts, social sharing artwork, robots.txt and response header declarations. `server.mjs` is a compatibility entry point that starts Vite, not a bespoke HTTP server or production server.

## Validation

Signal-node revision: tested all three contextual cards through selection and keyboard focus, plus close-button and Escape dismissal. Mobile card bounds fit within the viewport at 445 px; desktop review found no horizontal overflow or browser errors. The Vite production build, local-resource/anchor checks and JavaScript syntax checks pass. Pure pointer hover and OS touch emulation were not independently exercised; the reviewed click/focus behaviour uses the same card presentation.

The root-network revision passes the Vite production build, local-resource and anchor checks, JavaScript syntax checks, and whitespace checks. Browser review at 1200 px desktop and 445 px mobile found no horizontal overflow or browser errors. Four carapace images load correctly and were visually reviewed in the page layout. Earlier pause/resume, navigation, and reduced-motion implementation remains intact; OS reduced-motion emulation has not been exercised.

The carapace source and full generation prompt are in `brand/assets/patterns/crab-carapace-natural.png` and `brand/assets/patterns/crab-carapace-natural.prompt.md` at the repository root. The website uses an alpha-preserving WebP export. Regenerate the branching SVG fallback after changing creek geometry with `node scripts/export-creek-fallback.mjs` from the repository root.

## Existing publication

The user has prohibited further Sites hosting. The local project is disconnected from Sites and no future deployment is authorized. A private copy was published before this instruction; its removal could not be completed because the available connected tools expose no unpublish action and computer use cannot access the app's publishing controls. Do not describe that publication as removed.
