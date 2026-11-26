<script setup>
import { onMounted, ref } from 'vue'
import { API_BASE_URL } from '../api.js'
import closeIcon from '../assets/close.svg'
import refreshIcon from '../assets/refresh-hvid.svg'
import { useModal } from '@/composables/useModal'

const { modal, closeModal, handleBackdropClick } = useModal()

const emit = defineEmits(['close'])
const users = ref([])
const errorMessage = ref('')
const isRefreshing = ref(false)

async function loadUsers() {
  isRefreshing.value = true

  try {
    const response = await fetch(`${API_BASE_URL}/api/admin/users`, {
      credentials: 'include',
    })

    const data = await response.json()

    if (!response.ok) {
      errorMessage.value = data.message || 'Brugerne kunne ikke hentes'
      return
    }

    users.value = data.data
    errorMessage.value = ''
  } finally {
    isRefreshing.value = false
  }
}

async function forcePasswordChange(user) {
  const response = await fetch(`${API_BASE_URL}/api/admin/users/${user.id}/force-password-change`, {
    method: 'PATCH',
    credentials: 'include',
  })

  if (!response.ok) {
    const data = await response.json()
    errorMessage.value = data.message || 'Kravet kunne ikke oprettes'
    return
  }

  user.mustChangePassword = true
}

async function deleteUser(user) {
  const confirmed = window.confirm(`Er du sikker på, at du vil slette kontoen for ${user.name}?`)

  if (!confirmed) {
    return
  }

  const response = await fetch(`${API_BASE_URL}/api/admin/users/${user.id}`, {
    method: 'DELETE',
    credentials: 'include',
  })

  const data = await response.json()

  if (!response.ok) {
    errorMessage.value = data.message || 'Kontoen kunne ikke slettes'
    return
  }

  users.value = users.value.filter((item) => item.id !== user.id)
}

onMounted(loadUsers)
</script>

<template>
  <dialog
    ref="modal"
    class="modal brugeroversigt"
    @click="handleBackdropClick"
    @close="emit('close')"
  >
    <button class="modalClose" type="button" aria-label="Luk" @click="closeModal">
      <img :src="closeIcon" alt="" />
    </button>

    <div class="user-refresh">
      <h2>Bruger oversigt</h2>
      <button
        type="button"
        class="refresh-button"
        :class="{ 'refresh-button--loading': isRefreshing }"
        :disabled="isRefreshing"
        aria-label="Opdatér brugeroversigt"
        @click="loadUsers"
      >
        <img :src="refreshIcon" alt="" />
      </button>
    </div>
    <p v-if="errorMessage" role="alert">
      {{ errorMessage }}
    </p>

    <table>
      <thead>
        <tr>
          <th>Navn</th>
          <th>Email</th>
          <th>Sidst aktiv</th>
          <th>Adgangskode</th>
          <th>Handling</th>
        </tr>
      </thead>

      <tbody>
        <tr v-for="user in users" :key="user.id">
          <td>{{ user.name }}</td>
          <td>{{ user.email }}</td>
          <td>
            {{ user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString('da-DK') : 'Ukendt' }}
          </td>
          <td>
            <span v-if="user.mustChangePassword">Afventer</span>

            <button v-else type="button" @click="forcePasswordChange(user)">Tving skift</button>
          </td>
          <td><button type="button" @click="deleteUser(user)">Slet konto</button></td>
        </tr>
      </tbody>
    </table>
  </dialog>
</template>
