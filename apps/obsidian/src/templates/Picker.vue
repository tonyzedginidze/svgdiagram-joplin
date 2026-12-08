<script setup>
import { computed, nextTick, onBeforeUnmount, ref, useId } from 'vue';
const props = defineProps({ modelValue: { type: String, required: true }, options: { type: Array, required: true }, label: { type: String, required: true } });
const emit = defineEmits(['update:modelValue']);
const id = useId(), open = ref(false), active = ref(0), root = ref(null), trigger = ref(null), menu = ref(null);
const selected = computed(() => props.options.find(option => option.value === props.modelValue));
function outside(event) { if (!root.value.contains(event.target)) close(false); }
function show() {
  open.value = true;
  active.value = Math.max(0, props.options.findIndex(option => option.value === props.modelValue));
  document.addEventListener('pointerdown', outside);
  nextTick(() => { menu.value?.focus(); menu.value?.children[active.value]?.scrollIntoView({ block: 'nearest' }); });
}
function close(refocus = true) {
  open.value = false;
  document.removeEventListener('pointerdown', outside);
  if (refocus) trigger.value?.focus();
}
function choose(index) { emit('update:modelValue', props.options[index].value); close(); }
function move(index) {
  active.value = Math.min(props.options.length - 1, Math.max(0, index));
  menu.value?.children[active.value]?.scrollIntoView({ block: 'nearest' });
}
function onKey(event) {
  const keys = { ArrowDown: () => move(active.value + 1), ArrowUp: () => move(active.value - 1), Home: () => move(0), End: () => move(props.options.length - 1), Enter: () => choose(active.value), ' ': () => choose(active.value), Escape: () => close() };
  if (event.key === 'Tab') return close(false);
  if (!keys[event.key]) return;
  event.preventDefault(); keys[event.key]();
}
onBeforeUnmount(() => document.removeEventListener('pointerdown', outside));
</script>
<template>
  <div ref="root" class="sd-picker">
    <button ref="trigger" type="button" class="sd-picker-trigger" aria-haspopup="listbox" :aria-expanded="open" :aria-controls="`${id}-menu`" :aria-label="`${label}: ${selected?.label}`" @click="open ? close() : show()" @keydown.down.prevent="show" @keydown.up.prevent="show">
      <span>{{ selected?.label }}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button>
    <ul v-show="open" :id="`${id}-menu`" ref="menu" class="sd-picker-menu" role="listbox" tabindex="-1" :aria-label="label" :aria-activedescendant="open ? `${id}-${active}` : undefined" @keydown="onKey">
      <li v-for="(option, index) in options" :id="`${id}-${index}`" :key="option.value" role="option" :aria-selected="option.value === modelValue" :class="{ active: index === active }" @click="choose(index)" @pointermove="active = index">
        <span>{{ option.label }}</span><small v-if="option.note">{{ option.note }}</small>
      </li>
    </ul>
  </div>
</template>
