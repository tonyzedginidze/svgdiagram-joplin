import { ref, watch } from 'vue';
import { ACCENT_PALETTE, DEFAULT_PALETTE, FONT_IDS, resolveFont } from '@svgdiagram/diagram/web';

export const ACCENTS = [DEFAULT_PALETTE[0], ...ACCENT_PALETTE.map(accent => accent.color)];
export const STYLES = [{ value: 'clean', label: 'Clean' }, { value: 'mono', label: 'Mono' }, { value: 'color', label: 'Color' }];
export const FONTS = FONT_IDS.map(id => ({ value: id, label: resolveFont(id).cssName }));
const TITLE_DELAY = 700;
const APPEARANCE_DELAY = 200;

// Re-renders after appearance edits: after a pause in typing, almost at once for a pick, one render at a time, always
// ending on the latest values.
export function useAutoApply({ title, font, style, color }, { changed, apply, onError }) {
  const updating = ref(false);
  let timer = null, queued = false, disposed = false;
  async function run() {
    if (disposed || !changed()) return;
    if (updating.value) { queued = true; return; }
    updating.value = true;
    try { await apply(); }
    catch (error) { if (!disposed) onError(error); }
    finally {
      updating.value = false;
      if (queued && !disposed) { queued = false; run(); }
    }
  }
  const schedule = delay => { clearTimeout(timer); timer = setTimeout(run, delay); };
  watch(title, () => schedule(TITLE_DELAY));
  watch([font, style, color], () => schedule(APPEARANCE_DELAY));
  return { updating, dispose() { disposed = true; clearTimeout(timer); } };
}

// The first accent leaves the style's own palette, so a multi-color style keeps its colors until an accent is picked.
export const accentPalette = color => (color === ACCENTS[0] ? undefined : [color]);
