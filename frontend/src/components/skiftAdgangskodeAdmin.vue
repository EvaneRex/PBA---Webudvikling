<script setup>
import { ref } from 'vue'
import closeIcon from '../assets/close.svg'
import { API_BASE_URL } from '../api.js'
import { useModal } from '@/composables/useModal'

const emit = defineEmits(['close'])
const newPassword = ref('')
const repeatPassword = ref('')
const currentPassword = ref('')
const errorMessage = ref('')
const successMessage = ref('')
const { modal, closeModal, handleBackdropClick } = useModal()

async function updatePassword() {
  errorMessage.value = ''
  successMessage.value = ''

  if (!currentPassword.value) {
    errorMessage.value = 'Indtast din nuværende adgangskode'
    return
  }

  if (!newPassword.value || !repeatPassword.value) {
    errorMessage.value = 'Udfyld begge felter til den nye adgangskode'
    return
  }

  if (newPassword.value !== repeatPassword.value) {
    errorMessage.value = 'De nye adgangskoder er ikke ens'
    return
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/me/password`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        currentPassword: currentPassword.value,
        newPassword: newPassword.value,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      errorMessage.value = data.message || 'Adgangskoden kunne ikke ændres'
      return
    }

    successMessage.value = 'Din adgangskode er blevet ændret'
    currentPassword.value = ''
    newPassword.value = ''
    repeatPassword.value = ''
  } catch {
    errorMessage.value = 'Der opstod en fejl. Prøv igen.'
  }
}
</script>

<template>
  <dialog ref="modal" class="modal opdater" @click="handleBackdropClick" @close="emit('close')">
    <button class="modalClose" type="button" aria-label="Luk" @click="closeModal">
      <img :src="closeIcon" alt="" />
    </button>

    <h2>Skift adgangskode</h2>

    <form @submit.prevent="updatePassword">
      <label for="current-password">Nuværende adgangskode</label>
      <input
        id="current-password"
        v-model="currentPassword"
        type="password"
        autocomplete="current-password"
      />

      <label for="new-password">Ny adgangskode</label>
      <input id="new-password" v-model="newPassword" type="password" autocomplete="new-password" />

      <label for="repeat-password">Gentag ny adgangskode</label>
      <input
        id="repeat-password"
        v-model="repeatPassword"
        type="password"
        autocomplete="new-password"
      />

      <p v-if="errorMessage" class="errorMessage" role="alert">
        {{ errorMessage }}
      </p>
      <p v-if="successMessage" class="successMessage" role="status">
        {{ successMessage }}
      </p>

      <button type="submit">Gem ny adgangskode</button>
    </form>
  </dialog>
</template>
