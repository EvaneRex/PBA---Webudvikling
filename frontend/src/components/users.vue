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

    <table>
      <tr>
        <th>Navn</th>
        <th>Email</th>
        <th>Handling</th>
      </tr>
      <tr v-for="user in users" :key="user.id">
        <td>{{ user.name }}</td>
        <td>{{ user.email }}</td>
        <td>
          <span v-if="user.mustChangePassword">Afventer</span>

          <button v-else type="button" @click="forcePasswordChange(user)">
            Kræv adgangskodeskift
          </button>
        </td>
      </tr>
    </table>
  </section>
</template>
