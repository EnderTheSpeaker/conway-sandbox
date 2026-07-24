# Conway Sandbox

A browser-based Conway's Game of Life sandbox for creating, simulating, saving, recording, importing, exporting, and sharing cellular automata.

## Features

- Adjustable boards up to 500 Ã— 500 cells
- Play, pause, step, rewind, undo, and redo
- Paint, erase, toggle, pan, and pattern tools
- Wraparound edges
- Seeded random generation
- Built-in and custom pattern libraries
- Pattern search, categories, favorites, and recent patterns
- RLE import and export
- Local setup and recording storage
- JSON import and export
- Shareable setup codes and URLs
- PNG and WebM export
- Population, birth, and death graphs
- Extinction, stable-state, and cycle detection
- Keyboard shortcuts and mobile controls
- Light, dark, and system themes
- Installable Progressive Web App
- Offline support and update detection

## Development

Requirements:

- Node.js 20.19 or newer
- npm

Install and run:

```bash
npm install
npm run dev
```

Validate and build:

```bash
npm run validate
npm run test:performance
```

Preview the production build:

```bash
npm run build
npm run preview
```

## Privacy

The application runs locally in the browser. Saves, recordings, preferences, and custom patterns remain in browser storage unless exported or shared.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

No open-source license is currently granted. The source is publicly visible, but this repository does not grant reuse, redistribution, or modification rights.
