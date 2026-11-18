<script setup>
import { onMounted, ref } from 'vue'
import { API_BASE_URL } from '../api.js'

const users = ref([])
const errorMessage = ref('')

async function loadUsers() {
  const response = await fetch(`${API_BASE_URL}/api/admin/users`, {
    credentials: 'include',
  })

  const data = await response.json()

  if (!response.ok) {
    errorMessage.value = data.message || 'Brugerne kunne ikke hentes'
    return
  }

  users.value = data.data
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

onMounted(loadUsers)
</script>

<template>
  <section>
    <h1>Bruger oversigt</h1>
    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>

    <div v-for="user in users" :key="user.id">
      <h2>{{ user.name }}</h2>
      <p>{{ user.email }}</p>

      <p v-if="user.mustChangePassword">Skal skifte adgangskode ved næste login</p>

      <button
        v-if="user.role === 'USER' && !user.mustChangePassword"
        type="button"
        @click="forcePasswordChange(user)"
      >
        Kræv adgangskodeskift
      </button>
    </div>
  </section>
</template>
