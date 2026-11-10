<script setup>
import { API_BASE_URL } from '../api.js'
import { ref } from 'vue'
import closeIcon from '../assets/close.svg'

const emit = defineEmits(['close', 'open-register', 'login-success'])

const email = ref('')
const password = ref('')
const errorMessage = ref('')

async function login() {
  const response = await fetch(`${API_BASE_URL}/api/login`, {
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
    errorMessage.value = data.message || 'Tjek indtastede oplysninger'
    return
  }

  console.log('Logget ind:', data)
  emit('login-success', data)
}

function openRegister() {
  emit('open-register')
}
</script>

<template>
  <dialog open class="modal login">
    <button class="modalClose" type="button" aria-label="Luk" @click="emit('close')">
      <img :src="closeIcon" alt="" />
    </button>
    <h2>Login</h2>
    <p>Login med email og adgangskode for at tilgå personligt dashboard</p>
    <form @submit.prevent="login">
      <input v-model="email" type="email" placeholder="Email" required />
      <input v-model="password" type="password" placeholder="Adgangskode" required />
      <p v-if="errorMessage" class="errorMessage" role="alert">
        {{ errorMessage }}
      </p>

      <div>
        <button type="submit">Log ind</button>

        <button type="button" @click="openRegister">Opret profil</button>
      </div>
    </form>
    <p>Glemt adgangskode?</p>
  </dialog>
</template>
