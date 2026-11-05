<script setup>
import { ref } from 'vue'

const emit = defineEmits(['user-created'])

const email = ref('')
const password = ref('')
const errorMessage = ref('')

async function login() {
  const response = await fetch('http://localhost:3000/api/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({
      email: email.value,
      password: password.value,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    errorMessage.value = data.message || 'Brugeren kunne ikke oprettes'
    return
  }

  console.log('Logget ind:', data)
  emit('user-created')
}
</script>

<template>
  <dialog open>
    <h2>Login</h2>
    <p>Login med email og adgangskode for at tilgå personligt dashboard</p>
    <form @submit.prevent="login">
      <input v-model="email" type="email" placeholder="Email" required />
      <input v-model="password" type="password" placeholder="Adgangskode" required />

      <div>
        <button type="submit">Log ind</button>

        <button type="button" @click="emit('open-register')">Opret profil</button>
      </div>
    </form>
    <p>Glemt adgangskode?</p>
  </dialog>
</template>
