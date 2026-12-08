<script setup>
import { computed } from 'vue';
import Picker from './Picker.vue';
import './templates.css';
import { ACCENTS, FONTS, STYLES } from './appearance.js';
const title = defineModel('title', { type: String, required: true });
const style = defineModel('style', { type: String, required: true });
const font = defineModel('font', { type: String, required: true });
const color = defineModel('color', { type: String, required: true });
const customAccent = computed(() => !ACCENTS.includes(color.value));
</script>
<template>
  <div class="sd-appearance">
    <label class="sd-field"><span>Title</span><input v-model="title" type="text" maxlength="140"/></label>
    <div class="sd-appearance-row">
      <div class="sd-field"><span id="sd-style-label">Style</span><div class="sd-segmented" role="radiogroup" aria-labelledby="sd-style-label"><button v-for="option in STYLES" :key="option.value" type="button" role="radio" :aria-checked="style === option.value" @click="style = option.value">{{ option.label }}</button></div></div>
      <div class="sd-field"><span>Font</span><Picker v-model="font" :options="FONTS" label="Font"/></div>
    </div>
    <div class="sd-field"><span id="sd-accent-label">Accent</span><div class="sd-swatches" role="radiogroup" aria-labelledby="sd-accent-label">
      <button v-for="accent in ACCENTS" :key="accent" type="button" role="radio" class="sd-swatch" :style="{ background: accent }" :aria-checked="color === accent" :aria-label="accent" @click="color = accent"/>
      <label :class="['sd-swatch', 'sd-swatch-custom', { selected: customAccent }]" :style="customAccent ? { background: color } : undefined" title="Custom color"><input v-model="color" type="color" aria-label="Custom accent color"/></label>
    </div></div>
  </div>
</template>
