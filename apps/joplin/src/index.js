import { generateDiagram } from '../../vscode/generation-api.mjs';
import https from 'node:https';

function nodeRequest(url, options) {
  return new Promise((resolve, reject) => {
    const request = https.request(url, { method: options.method, headers: options.headers, signal: options.signal }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('error', reject);
      response.on('end', () => resolve({
        ok: response.statusCode >= 200 && response.statusCode < 300,
        status: response.statusCode,
        json: async () => JSON.parse(Buffer.concat(chunks).toString('utf8')),
      }));
    });
    request.on('error', reject);
    request.end(options.body);
  });
}

joplin.plugins.register({
  onStart: async () => {
    const panel = await joplin.views.panels.create('svgdiagram.panel');
    await joplin.views.panels.setHtml(panel, '<div id="app"></div>');
    await joplin.views.panels.addScript(panel, './media/app.css');
    await joplin.views.panels.addScript(panel, './media/app.js');
    await joplin.views.panels.onMessage(panel, async request => {
      try {
        if (request?.type === 'generate') {
          if (typeof request.key !== 'string' || typeof request.prompt !== 'string' || request.prompt.trim().length < 3 || request.prompt.length > 2000) throw new Error('Enter an API key and a prompt.');
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 120000);
          try {
            return { ok: true, svg: await generateDiagram(request.key, request.prompt, controller.signal, nodeRequest) };
          } finally { clearTimeout(timeout); }
        }
        if (request?.type !== 'insert' || typeof request.svg !== 'string' || !/^\s*<svg[\s>]/i.test(request.svg)) throw new Error('Invalid diagram.');
        const note = await joplin.workspace.selectedNote();
        if (!note) throw new Error('Select a note before adding a diagram.');
        const fs = joplin.require('fs-extra');
        const file = `${await joplin.plugins.dataDir()}/diagram-${Date.now()}-${Math.random().toString(36).slice(2)}.svg`;
        const title = `${String(request.name || 'diagram').replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'diagram'}.svg`;
        let resource;
        try {
          await fs.writeFile(file, request.svg, 'utf8');
          resource = await joplin.data.post(['resources'], null, { title, mime: 'image/svg+xml' }, [{ path: file }]);
          if ((await joplin.workspace.selectedNote())?.id !== note.id) throw new Error('The selected note changed. Select it again and retry.');
          await joplin.commands.execute('insertText', `![${title}](:/${resource.id})`);
        } catch (error) {
          if (resource?.id) await joplin.data.delete(['resources', resource.id]);
          throw error;
        } finally { await fs.remove(file); }
        return { ok: true };
      } catch (error) {
        const timedOut = error?.name === 'AbortError' || error?.code === 'ETIMEDOUT';
        return { ok: false, error: timedOut ? 'The request timed out. Check your connection and try again.' : error?.message || 'Operation failed.' };
      }
    });
    await joplin.commands.register({ name: 'svgdiagram.open', label: 'Open SVG Diagram', iconName: 'fas fa-project-diagram', execute: async () => joplin.views.panels.show(panel, !(await joplin.views.panels.visible(panel))) });
    await joplin.views.toolbarButtons.create('svgdiagram.button', 'svgdiagram.open', 'editorToolbar');
    await joplin.views.menuItems.create('svgdiagram.menu', 'svgdiagram.open');
    await joplin.views.panels.hide(panel);
  }
});
