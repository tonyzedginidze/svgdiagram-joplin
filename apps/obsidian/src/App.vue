<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { resolveFont } from '@svgdiagram/diagram/web';
import { cleanSvg, svgDataUrl } from '../../canva/src/svg.js';
import AppearanceControls from './templates/AppearanceControls.vue';
import TemplateBrowser from './templates/TemplateBrowser.vue';
import { ACCENTS, accentPalette, useAutoApply } from './templates/appearance.js';
import { createTemplateService } from './templates/template-service.js';
import { createUuid } from './uuid.js';

const props = defineProps({ client: { type: String, required: true }, target: { type: String, required: true }, service: { type: Function, default: null }, insert: { type: Function, required: true }, insertLabel: { type: String, default: 'Add to note' }, initialMode: { type: String, default: 'templates' }, privacyText: { type: String, default: 'Nothing from your vault is sent.' } });
const templates = createTemplateService(props.client);
const mode = ref(props.initialMode), catalog = ref(null), template = ref(null), example = ref(null), applied = ref(null);
const title = ref(''), font = ref('inter'), style = ref('clean'), color = ref(ACCENTS[0]);
const operation = ref(null), message = ref('');
const consent = ref(false), prompt = ref(''), remaining = ref(null), aiSvg = ref(''), retry = ref(null);
const exampleUrl = computed(() => example.value ? svgDataUrl(example.value.svg) : '');
const aiUrl = computed(() => aiSvg.value ? svgDataUrl(aiSvg.value) : '');
const ready = computed(() => mode.value === 'ai' ? Boolean(aiSvg.value) : Boolean(example.value) && !updating.value);
let destroyed = false;
const appearance = () => ({ title: title.value, font: font.value, style: style.value, color: color.value });
async function render(id, values) {
  const result = await templates.example(id, { font: values.font, style: values.style, palette: accentPalette(values.color), title: values.title });
  if (destroyed) return;
  example.value = { svg: cleanSvg(result.svg), title: result.title };
  applied.value = { ...values, title: result.title };
  title.value = result.title;
}
const { updating, dispose } = useAutoApply({ title, font, style, color }, {
  changed: () => applied.value && Object.entries(appearance()).some(([key, value]) => applied.value[key] !== value),
  apply: () => { message.value = ''; return render(template.value.id, appearance()); },
  onError: error => { message.value = error.message; },
});
onMounted(async () => {
  try { const data = await templates.catalog(); if (!destroyed) catalog.value = data; }
  catch (error) { if (!destroyed) message.value = error.message; }
});
onBeforeUnmount(() => { destroyed = true; dispose(); });
watch(mode, () => { message.value = ''; });
async function run(name, task) {
  if (operation.value) return;
  operation.value = name; message.value = '';
  try { await task(); }
  catch (error) { if (!destroyed) message.value = error.message; }
  finally { if (!destroyed) operation.value = null; }
}
const open = choice => run('open', async () => {
  await render(choice.id, { ...appearance(), title: undefined });
  if (destroyed) return;
  template.value = choice;
  mode.value = 'diagram';
});
watch(consent, value => {
  if (value) run('quota', async () => { const result = await props.service('quota'); if (!destroyed) remaining.value = result.remaining; });
});
async function generate(same = false) {
  if (operation.value || !consent.value || prompt.value.trim().length < 3 || remaining.value === 0) return;
  if (same && retry.value?.prompt !== prompt.value.trim()) { message.value = 'The prompt changed. Start a new generation.'; return; }
  if (!same) retry.value = { actionId: createUuid(), prompt: prompt.value.trim() };
  await run('generate', async () => {
    try {
      const result = await props.service('generations', retry.value);
      if (destroyed) return;
      aiSvg.value = cleanSvg(result.svg); remaining.value = result.remaining; retry.value = null;
      message.value = 'Ready. Review your diagram before adding it.';
    } catch (error) {
      if (error.code?.endsWith('_trial_exhausted')) remaining.value = 0;
      throw error;
    }
  });
}
const insert = () => run('insert', async () => {
  const diagram = mode.value === 'ai'
    ? { svg: aiSvg.value, name: prompt.value.trim() || 'AI diagram', font: null }
    : { svg: example.value.svg, name: example.value.title || template.value.title, font: resolveFont(applied.value.font).cssName };
  const note = await props.insert(diagram);
  if (note && !destroyed) message.value = note;
});
</script>
<template>
  <div class="sd-app">
    <nav class="sd-tabs" aria-label="SVG Diagram">
      <button type="button" :aria-pressed="mode === 'templates'" :disabled="!!operation" @click="mode = 'templates'">Templates<span v-if="catalog" class="sd-count">{{ catalog.templates.length }}</span></button>
      <button type="button" :aria-pressed="mode === 'diagram'" :disabled="!!operation || !example" @click="mode = 'diagram'">Your diagram</button>
      <button v-if="service || $slots.ai" type="button" :aria-pressed="mode === 'ai'" :disabled="!!operation" @click="mode = 'ai'">AI generation</button>
    </nav>
    <TemplateBrowser v-show="mode === 'templates'" :catalog="catalog" :disabled="!!operation" @choose="open"/>
    <p v-if="operation === 'open'" class="sd-muted" role="status"><span class="sd-spinner" aria-hidden="true"/>Opening template…</p>
    <slot v-if="mode === 'ai' && $slots.ai" name="ai"/>
    <div v-else-if="mode !== 'templates'" class="sd-workspace">
      <fieldset class="sd-controls" :disabled="operation === 'insert' || operation === 'generate'">
        <template v-if="mode === 'diagram'">
          <button type="button" class="sd-back" @click="mode = 'templates'">← All templates</button>
          <strong class="sd-template-name">{{ template.title }}</strong>
          <AppearanceControls v-model:title="title" v-model:style="style" v-model:font="font" v-model:color="color"/>
          <p class="sd-muted">Changes apply automatically. Edit the text after adding it, or describe your own content with AI.</p>
        </template>
        <template v-else>
          <div class="sd-ai-heading"><strong>Turn words into a diagram</strong><span class="sd-badge">{{ remaining === null ? '10 free' : `${remaining} left` }}</span></div>
          <p>10 free AI generations per installation. No SVG Diagram account needed. Failed generations aren’t counted.</p>
          <label class="sd-check sd-consent"><input v-model="consent" type="checkbox"/>Send my prompt and an anonymous installation ID to svgdiagram.ai to generate diagrams and track my allowance.</label>
          <label class="sd-field"><span>Describe your diagram</span><textarea v-model="prompt" maxlength="2000" rows="5" placeholder="Compare renewable and nonrenewable energy"/></label>
          <button type="button" class="mod-cta sd-wide" :disabled="!consent || prompt.trim().length < 3 || remaining === 0" @click="generate()">{{ operation === 'generate' ? 'Generating…' : 'Generate diagram' }}</button>
          <button v-if="retry" type="button" class="sd-wide" :disabled="!consent || retry.prompt !== prompt.trim()" @click="generate(true)">Retry same request</button>
          <p v-if="remaining === 0">Your AI allowance is used. Templates stay free.</p>
          <p class="sd-muted">{{ privacyText }} <a href="https://svgdiagram.ai/privacy">Privacy</a> · <a href="https://svgdiagram.ai/terms">Terms</a></p>
        </template>
      </fieldset>
      <section :class="['sd-preview-panel', { 'sd-updating': mode === 'diagram' && updating }]" aria-label="Diagram preview" :aria-busy="mode === 'diagram' && updating">
        <div class="sd-preview">
          <img v-if="mode === 'diagram' && exampleUrl" :src="exampleUrl" :alt="`${template.title} preview`"/>
          <img v-else-if="mode === 'ai' && aiUrl" :src="aiUrl" alt="Generated diagram preview"/>
          <p v-else>Your generated diagram will appear here.</p>
          <span v-if="mode === 'diagram' && updating" class="sd-updating-badge" role="status"><span class="sd-spinner" aria-hidden="true"/>Updating</span>
        </div>
        <button type="button" class="mod-cta sd-wide" :disabled="!!operation || !ready" @click="insert">{{ operation === 'insert' ? 'Adding…' : insertLabel }}</button>
        <p class="sd-muted">{{ target }}.</p>
      </section>
    </div>
    <p v-if="message" role="status" aria-live="polite" class="sd-notice">{{ message }}</p>
  </div>
</template>
