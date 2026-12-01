<script setup>
import { ref } from 'vue'
import { API_BASE_URL } from '@/api.js'
import vectorIcon from '@/assets/vector.svg'
import ExpandTransition from './ExpandTransition.vue'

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
      <span>Se tjekliste</span>
        <img
        :src="vectorIcon"
        alt=""
        aria-hidden="true"
        class="checklist-accordion__arrow"
        :class="{ 'checklist-accordion__arrow--closed': !expanded }"
        />
    </button>
    <ExpandTransition>
    <div v-if="expanded" class="checklist-accordion__content">
      <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
      <label v-for="item in props.checklist.items" :key="item.id" class="checklist-accordion__item">
        <input type="checkbox" :checked="item.completed" :disabled="savingIds.has(item.id)" @change="setCompleted(item, $event.target.checked, $event.target)" />
        <span :class="{ 'checklist-accordion__done': item.completed }">{{ item.text }}</span>
      </label>
    </div>
    </ExpandTransition>
  </div>
</template>


