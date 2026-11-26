<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { API_BASE_URL } from '../api.js'
import { useModal } from '@/composables/useModal'

const { modal } = useModal()
const router = useRouter()
const currentPassword = ref('')
const newPassword = ref('')
const repeatPassword = ref('')
const errorMessage = ref('')
const successMessage = ref('')
const name = ref('')
const email = ref('')

async function changePassword() {
  errorMessage.value = ''
  successMessage.value = ''

  if (newPassword.value !== repeatPassword.value) {
    errorMessage.value = 'Adgangskoderne er ikke ens'
    return
  }

  const response = await fetch(`${API_BASE_URL}/api/me/password`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({
      name: name.value,
      email: email.value,
      currentPassword: currentPassword.value,
      newPassword: newPassword.value,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    errorMessage.value = data.message || 'Adgangskoden kunne ikke ændres'
    return
  }

  successMessage.value = 'Din adgangskode er ændret'
  await router.push('/dashboard')
  window.location.reload()
}

async function loadProfile() {
  const response = await fetch(`${API_BASE_URL}/api/me`, {
    credentials: 'include',
  })

  if (!response.ok) {
    return
  }

  const user = await response.json()
  name.value = user.name
  email.value = user.email
}

onMounted(() => {
  loadProfile()
})
</script>

<template>
  <dialog ref="modal" class="modal login" @cancel.prevent>
    <h1>Skift adgangskode</h1>
    <p>Af sikkerhedsmæssige årsager skal du ændre din adgangskode.</p>

    <form @submit.prevent="changePassword">
      <label for="current-password">Nuværende adgangskode</label>
      <input id="current-password" v-model="currentPassword" type="password" required />

      <label for="new-password">Ny adgangskode</label>
      <input id="new-password" v-model="newPassword" type="password" required />

      <label for="repeat-password">Gentag ny adgangskode</label>
      <input id="repeat-password" v-model="repeatPassword" type="password" required />

      <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
      <p v-if="successMessage">{{ successMessage }}</p>

      <button type="submit" class="tving">Skift adgangskode</button>
    </form>
  </dialog>
</template>
