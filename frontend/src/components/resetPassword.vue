<script setup>
import { onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { API_BASE_URL } from '@/api.js'

const emit = defineEmits(['return-to-login'])

const route = useRoute()
const token = typeof route.query.token === 'string' ? route.query.token : ''

const newPassword = ref('')
const repeatPassword = ref('')
const errorMessage = ref(token ? '' : 'Nulstillingslinket mangler eller er ugyldigt.')
const successMessage = ref('')

let redirectTimer

function goToLogin() {
  clearTimeout(redirectTimer)
  emit('return-to-login')
}

onUnmounted(() => clearTimeout(redirectTimer))

async function resetPassword() {
  errorMessage.value = ''
  successMessage.value = ''

  if (!token) {
    errorMessage.value = 'Nulstillingslinket mangler eller er ugyldigt.'
    return
  }

  if (newPassword.value !== repeatPassword.value) {
    errorMessage.value = 'Adgangskoderne er ikke ens.'
    return
  }

  const passwordRegex = /^(?=.*[a-zæøå])(?=.*[A-ZÆØÅ])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/

  if (newPassword.value.length > 200 || !passwordRegex.test(newPassword.value)) {
    errorMessage.value =
      'Adgangskoden skal have mindst 8 tegn, stort og lille bogstav, et tal og et specialtegn.'
    return
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/password-reset/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        token,
        newPassword: newPassword.value,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      errorMessage.value = data.message || 'Adgangskoden kunne ikke ændres.'
      return
    }

    successMessage.value = data.message
    redirectTimer = setTimeout(goToLogin, 5000)
  } catch {
    errorMessage.value = 'Kunne ikke kontakte serveren.'
  }
}
</script>

<template>
  <main class="resetPassword">
    <h1>Nulstil adgangskode</h1>

    <form v-if="!successMessage" @submit.prevent="resetPassword">
      <label for="new-password">Ny adgangskode</label>
      <input
        id="new-password"
        v-model="newPassword"
        type="password"
        autocomplete="new-password"
        maxlength="200"
        required
      />

      <label for="repeat-password">Gentag adgangskode</label>
      <input
        id="repeat-password"
        v-model="repeatPassword"
        type="password"
        autocomplete="new-password"
        maxlength="200"
        required
      />

      <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
      <button type="submit">Gem adgangskode</button>
    </form>

    <div v-if="successMessage">
      <p>Du bliver sendt videre til login om 5 sekunder.</p>
      <button type="button" @click="goToLogin">Gå til login nu</button>
    </div>
  </main>
</template>
