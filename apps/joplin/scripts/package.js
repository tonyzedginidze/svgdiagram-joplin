import { dirname, resolve } from 'node:path';
import { cp, mkdir, rm } from 'node:fs/promises';
import { bundleApp } from '../../canva/scripts/package.js';

const base = resolve(import.meta.dirname, '..');
const output = resolve(base, 'dist');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
const vue = dirname(Bun.resolveSync('vue/package.json', resolve(base, '../obsidian')));
await bundleApp({ entry: resolve(base, 'src/main.js'), outputDirectory: resolve(output, 'media'), aliases: { vue }, globalName: 'SVGDiagramJoplin', translations: {}, scriptFile: 'app.js', cssFile: 'app.css' });
const host = await Bun.build({ entrypoints: [resolve(base, 'src/index.js')], outdir: output, target: 'node', format: 'cjs', external: ['api'] });
if (!host.success) throw new Error('Joplin plugin build failed');
await cp(resolve(base, 'src/manifest.json'), resolve(output, 'manifest.json'));
await mkdir(resolve(base, 'publish'), { recursive: true });
await rm(resolve(base, 'publish/ai.svgdiagram.joplin.jpl'), { force: true });
const zip = Bun.spawn(['zip', '-qr', resolve(base, 'publish/ai.svgdiagram.joplin.jpl'), '.'], { cwd: output, stdout: 'inherit', stderr: 'inherit' });
if (await zip.exited) throw new Error('Joplin package failed');
await cp(resolve(base, 'src/manifest.json'), resolve(base, 'publish/ai.svgdiagram.joplin.json'));
