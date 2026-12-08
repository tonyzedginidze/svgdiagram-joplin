# SVG Diagram for Joplin

Browse SVG Diagram templates, restyle their examples, and insert them into Joplin notes. Templates load from svgdiagram.ai. Optional AI generation uses an SVG Diagram Power or Max API key and a diagram credit; the key is not saved.

## Build

With Bun 1.4.3, run `bun install --frozen-lockfile --ignore-scripts` followed by `bun run --cwd apps/joplin package`. The Joplin plugin is created at `apps/joplin/publish/ai.svgdiagram.joplin.jpl`.
