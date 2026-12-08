<script setup>
import { computed, ref, watch } from 'vue';
import { designMatchesQuery } from '@svgdiagram/diagram/web';
import Picker from './Picker.vue';
import './templates.css';
const PAGE_SIZE = 24;
const props = defineProps({ catalog: { type: Object, default: null }, query: { type: String, default: '' }, disabled: { type: Boolean, default: false } });
const emit = defineEmits(['choose']);
const search = ref(props.query), category = ref(''), shown = ref(PAGE_SIZE);
const inCategory = template => !category.value || template.categories.includes(category.value);
const matches = computed(() => (props.catalog?.templates ?? []).filter(template => inCategory(template) && designMatchesQuery(template, search.value)));
const visible = computed(() => matches.value.slice(0, shown.value));
const categoryOptions = computed(() => {
  const templates = (props.catalog?.templates ?? []).filter(template => designMatchesQuery(template, search.value));
  const counted = (props.catalog?.categories ?? []).map(item => ({ value: item.id, label: item.title, count: templates.filter(template => template.categories.includes(item.id)).length }));
  return [{ value: '', label: 'All categories', note: String(templates.length) }, ...counted.filter(item => item.count || item.value === category.value).map(({ count, ...item }) => ({ ...item, note: String(count) }))];
});
const previewUrl = id => `${props.catalog.previewBase}/${encodeURIComponent(id)}/preview.png`;
watch(() => props.query, value => { search.value = value; });
watch([search, category], () => { shown.value = PAGE_SIZE; });
</script>
<template>
  <div class="sd-templates">
    <div class="sd-filters">
      <label class="sd-search"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m10.5 10.5 3 3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><input v-model="search" type="text" maxlength="80" placeholder="Search timeline, org chart, funnel…" aria-label="Search templates"/></label>
      <Picker v-if="catalog" v-model="category" :options="categoryOptions" label="Category"/>
    </div>
    <p v-if="!catalog" class="sd-muted">Loading templates…</p>
    <template v-else>
      <p class="sd-muted">{{ matches.length }} {{ matches.length === 1 ? 'template' : 'templates' }}</p>
      <ul class="sd-template-grid"><li v-for="template in visible" :key="template.id"><button type="button" class="sd-template-card" :disabled="disabled" @click="emit('choose', template)"><img :src="previewUrl(template.id)" alt="" loading="lazy" decoding="async"/><span>{{ template.title }}</span></button></li></ul>
      <p v-if="!matches.length" class="sd-muted">No templates match. Try another search or category.</p>
      <button v-if="shown < matches.length" type="button" class="sd-more" @click="shown += PAGE_SIZE">Show more templates</button>
    </template>
  </div>
</template>
