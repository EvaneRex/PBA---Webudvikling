<script setup>
import { ref } from 'vue'
import { API_BASE_URL } from '@/api.js'

const props = defineProps({
  checklist: { type: Object, required: true },
})
const expanded = ref(false)
const savingIds = ref(new Set())
const errorMessage = ref('')

async function setCompleted(item, completed, element) {
  if (savingIds.value.has(item.id)) return
  savingIds.value = new Set([...savingIds.value, item.id])
  errorMessage.value = ''
  try {
    const response = await fetch(`${API_BASE_URL}/api/me/checklist-items/${encodeURIComponent(item.id)}`, {
      method: 'PUT', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed }),
    })
    if (!response.ok) throw new Error('Kunne ikke gemme ændringen')
    item.completed = completed
  } catch (error) {
    errorMessage.value = error.message
    element.checked = item.completed
  } finally {
    const next = new Set(savingIds.value)
    next.delete(item.id)
    savingIds.value = next
  }
}
</script>

<template>
  <div class="checklist-accordion">
    <button type="button" class="checklist-accordion__toggle" :aria-expanded="expanded" @click="expanded = !expanded">
      <span>Se tjekliste</span><span aria-hidden="true">{{ expanded ? '⌃' : '⌄' }}</span>
    </button>
    <div v-if="expanded" class="checklist-accordion__content">
      <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
      <label v-for="item in props.checklist.items" :key="item.id" class="checklist-accordion__item">
        <input type="checkbox" :checked="item.completed" :disabled="savingIds.has(item.id)" @change="setCompleted(item, $event.target.checked, $event.target)" />
        <span :class="{ 'checklist-accordion__done': item.completed }">{{ item.text }}</span>
      </label>
    </div>
  </div>
</template>

<style scoped lang="scss">
.checklist-accordion { background: #f3f7f6; border-radius: 1.25rem; color: #173f45; overflow: hidden; }
.checklist-accordion__toggle { display: flex; justify-content: space-between; align-items: center; gap: 1rem; width: 100%; padding: 1rem 1.25rem; border: 0; background: transparent; color: inherit; font: inherit; font-weight: 700; cursor: pointer; text-align: left; }
.checklist-accordion__content { padding: 0 1.25rem 1rem; }
.checklist-accordion__item { display: flex; gap: .9rem; align-items: center; padding: .75rem 0; border-bottom: 1px solid #b4cdd0; cursor: pointer; }
.checklist-accordion__item:last-child { border-bottom: 0; }
.checklist-accordion__item input { accent-color: #173f45; width: 1.25rem; height: 1.25rem; flex-shrink: 0; }
.checklist-accordion__done { text-decoration: line-through; opacity: .65; }
</style>
