<script setup>
import { API_BASE_URL } from '@/api.js'
import { ref } from 'vue'
import closeIcon from '../assets/close.svg'
import { useModal } from '@/composables/useModal'

const emit = defineEmits(['close', 'open-register', 'login-success'])
const { modal, closeModal, handleBackdropClick } = useModal()
const email = ref('')
const password = ref('')
const errorMessage = ref('')
const showForgotPassword = ref(false)
const resetMessage = ref('')
const resetError = ref('')

async function requestPasswordReset() {
  resetMessage.value = ''
  resetError.value = ''

  try {
    const response = await fetch(`${API_BASE_URL}/api/password-reset/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email: email.value.trim().toLowerCase() }),
    })

    const data = await response.json()

    if (!response.ok) {
      resetError.value = data.message || 'Anmodningen kunne ikke sendes.'
      return
    }

    resetMessage.value = data.message
  } catch {
    resetError.value = 'Kunne ikke kontakte serveren.'
  }
}

async function login() {
  const response = await fetch(`${API_BASE_URL}/api/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({
      email: email.value.trim().toLowerCase(),
      password: password.value,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    errorMessage.value = data.message || 'Tjek indtastede oplysninger'
    return
  }
  emit('login-success', data)
}

function openRegister() {
  emit('open-register')
}
</script>

<template>
  <dialog ref="modal" class="modal login" @click="handleBackdropClick" @close="emit('close')">
    <button class="modalClose" type="button" aria-label="Luk" @click="closeModal">
      <img :src="closeIcon" alt="" />
    </button>
    <h2>Login</h2>
    <p>Login med email og adgangskode for at tilgå personligt dashboard</p>
    <form v-if="!showForgotPassword" @submit.prevent="login">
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

    <button
      v-if="!showForgotPassword"
      type="button"
      @click="showForgotPassword = true"
      class="glemt"
    >
      Glemt adgangskode?
    </button>

    <form v-else @submit.prevent="requestPasswordReset">
      <label for="reset-email">Email</label>
      <input id="reset-email" v-model="email" type="email" autocomplete="email" required />

      <p v-if="resetMessage" role="status">{{ resetMessage }}</p>
      <p v-if="resetError" role="alert">{{ resetError }}</p>

      <div>
        <button type="submit">Send nulstillingslink</button>
        <button type="button" @click="showForgotPassword = false">Tilbage til login</button>
      </div>
    </form>
  </dialog>
</template>
