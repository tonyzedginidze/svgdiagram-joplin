<script setup>
import { ref } from 'vue';
import Makers from '../../obsidian/src/App.vue';
import { cleanSvg, svgDataUrl } from '../../canva/src/svg.js';

const mode = ref('makers');
const key = ref('');
const prompt = ref('');
const svg = ref('');
const busy = ref(false);
const error = ref('');
const message = ref('');

async function send(message) {
  const response = await webviewApi.postMessage(message);
  if (!response?.ok) throw new Error(response?.error || 'The request could not be completed.');
  return response;
}
async function insert(diagram) {
  message.value = '';
  await send({ type: 'insert', ...diagram });
  message.value = 'Added to the selected note.';
}
async function generate() {
  if (busy.value || !key.value.trim() || prompt.value.trim().length < 3) return;
  busy.value = true; error.value = ''; message.value = '';
  try { svg.value = cleanSvg((await send({ type: 'generate', key: key.value.trim(), prompt: prompt.value.trim() })).svg); }
  catch (cause) { error.value = cause.message || 'Could not generate the diagram.'; }
  finally { busy.value = false; }
}
async function insertGenerated() {
  busy.value = true; error.value = '';
  try { await insert({ svg: svg.value, name: prompt.value }); }
  catch (cause) { error.value = cause.message || 'Could not add the diagram.'; }
  finally { busy.value = false; }
}
</script>
<template>
  <main class="browser-app">
    <header><h1>SVG Diagram</h1><p>Create a diagram and add it to your note.</p></header>
    <nav class="sd-tabs" aria-label="Creation method"><button :aria-pressed="mode === 'makers'" @click="mode = 'makers'">Free makers</button><button :aria-pressed="mode === 'ai'" @click="mode = 'ai'">AI generation</button></nav>
    <Makers v-if="mode === 'makers'" maker-only target="Add the SVG to the selected note" :insert="insert" />
    <section v-else class="ai-panel">
      <p>Generate with an SVG Diagram Power or Max API key. Each generation uses a diagram credit.</p>
      <label class="sd-field"><span>API key</span><input v-model="key" type="password" autocomplete="off" /></label>
      <label class="sd-field"><span>Describe your diagram</span><textarea v-model="prompt" maxlength="2000" rows="5" /></label>
      <p class="sd-muted">When you generate, your prompt and API key are sent to svgdiagram.ai. The key is not saved. <a href="https://svgdiagram.ai/privacy">Privacy</a></p>
      <button class="mod-cta" :disabled="busy || !key.trim() || prompt.trim().length < 3" @click="generate">{{ busy ? 'Working…' : 'Generate diagram' }}</button>
      <p v-if="error" role="alert">{{ error }}</p><p v-if="message" role="status">{{ message }}</p>
      <div v-if="svg" class="sd-preview"><img :src="svgDataUrl(svg)" alt="Generated diagram preview" /></div>
      <button v-if="svg" :disabled="busy" @click="insertGenerated">Add to note</button>
    </section>
  </main>
</template>
