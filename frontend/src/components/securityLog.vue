<script setup>
import { onMounted, ref } from 'vue'
import { API_BASE_URL } from '../api.js'
import closeIcon from '../assets/close.svg'
import { useModal } from '@/composables/useModal'

const emit = defineEmits(['close'])
const logs = ref([])
const errorMessage = ref('')
const { modal, closeModal, handleBackdropClick } = useModal()

async function loadLogs() {
  const response = await fetch(`${API_BASE_URL}/api/admin/security-logs`, {
    credentials: 'include',
  })

  const data = await response.json()

  if (!response.ok) {
    errorMessage.value = data.message || 'Sikkerhedsloggen kunne ikke hentes'
    return
  }

  logs.value = data.data
}

onMounted(loadLogs)
</script>

<template>
  <dialog
    ref="modal"
    class="modal sikkerhedslog"
    @click="handleBackdropClick"
    @close="emit('close')"
  >
    <button type="button" class="modalClose" aria-label="Luk sikkerhedslog" @click="closeModal">
      <img :src="closeIcon" alt="" />
    </button>

    <h2>Sikkerhedslog</h2>

    <p v-if="errorMessage" role="alert">
      {{ errorMessage }}
    </p>

    <table>
      <thead>
        <tr>
          <th>Tidspunkt</th>
          <th>Handling</th>
          <th>Bruger</th>
          <th>Status</th>
        </tr>
      </thead>

      <tbody>
        <tr v-for="log in logs" :key="log.id">
          <td>{{ new Date(log.createdAt).toLocaleString('da-DK') }}</td>
          <td>{{ log.action }}</td>
          <td>{{ log.email || 'Ukendt bruger' }}</td>
          <td>
            <span :class="`severity-${log.severity.toLowerCase()}`">
              {{ log.status }}
            </span>
          </td>
        </tr>
      </tbody>
    </table>
  </dialog>
</template>
