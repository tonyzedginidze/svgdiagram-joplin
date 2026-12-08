const API = 'https://svgdiagram.ai/rest/v1/designs';
export const PREVIEW_BASE = API;

async function call(path, init) {
  let response;
  try { response = await fetch(`${API}/${path}`, init); }
  catch { throw new Error('SVG Diagram is unreachable. Check your connection and try again.'); }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof result.error === 'string' && response.status < 500 ? result.error : 'Templates are unavailable right now. Try again shortly.');
  return result;
}

// Template examples render on svgdiagram.ai without an account; `client` names the plugin for usage counts.
export function createTemplateService(client) {
  return {
    async catalog() {
      const { categories, items } = await call('summaries');
      return { previewBase: PREVIEW_BASE, categories, templates: items };
    },
    example(id, appearance) {
      return call(`${encodeURIComponent(id)}/example`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Svgdiagram-Client': client }, body: JSON.stringify(appearance) });
    },
  };
}
