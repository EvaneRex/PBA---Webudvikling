<script setup>
import { ref } from 'vue'
import closeIcon from '../assets/close.svg'

const emit = defineEmits(['close'])

const password = ref('')
const errorMessage = ref('')

function deleteAccount() {
  errorMessage.value = ''

  if (!password.value) {
    errorMessage.value = 'Indtast din adgangskode for at fortsætte'
    return
  }
  console.log('Slet konto')
}
</script>

<template>
  <dialog open class="modal">
    <button type="button" aria-label="Luk" @click="emit('close')">
      <img :src="closeIcon" alt="" />
    </button>

    <h2>Slet konto?</h2>

    <p>Kontoen slettes permanent og kan ikke genskabes.</p>

    <form @submit.prevent="deleteAccount">
      <label for="delete-password">Nuværende adgangskode</label>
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

      <button type="button" @click="emit('close')">Annuller</button>

      <button type="submit">Slet konto</button>
    </form>
  </dialog>
</template>
