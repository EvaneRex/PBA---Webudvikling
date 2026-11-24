<script setup>
import { ref } from 'vue'
import closeIcon from '../assets/close.svg'
import { API_BASE_URL } from '../api.js'
import { useModal } from '@/composables/useModal'

const emit = defineEmits(['close', 'account-deleted'])

const password = ref('')
const errorMessage = ref('')
const { modal, closeModal, handleBackdropClick } = useModal()

async function deleteAccount() {
  errorMessage.value = ''

  if (!password.value) {
    errorMessage.value = 'Indtast din adgangskode for at fortsætte'
    return
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/me`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        password: password.value,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      errorMessage.value = data.message || 'Kontoen kunne ikke slettes'
      return
    }

    emit('account-deleted')
  } catch (error) {
    console.error(error)
    errorMessage.value = 'Der kunne ikke oprettes forbindelse til serveren'
  }
}
</script>

<template>
  <dialog ref="modal" class="modal slet" @click="handleBackdropClick" @close="emit('close')">
    <button class="modalClose" type="button" aria-label="Luk" @click="closeModal">
      <img :src="closeIcon" alt="" />
    </button>

    <h2>Slet konto?</h2>

    <p>Kontoen slettes permanent og kan ikke genskabes.</p>

    <form @submit.prevent="deleteAccount">
      <label for="delete-password">Indtast din adgangskode</label>
      <input
        id="delete-password"
        v-model="password"
        type="password"
        autocomplete="current-password"
        required
      />

      <p v-if="errorMessage" class="errorMessage" role="alert">
        {{ errorMessage }}
      </p>

      <div class="sletAnullerKnap">
        <button type="submit">Slet konto</button>
        <button type="button" @click="closeModal">Annuller</button>
      </div>
    </form>
  </dialog>
</template>
