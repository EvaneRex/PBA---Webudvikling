<script setup>
import { ref } from 'vue'
import closeIcon from '@/assets/close.svg'
import { API_BASE_URL } from '@/api.js'
import { useModal } from '@/composables/useModal'

const emit = defineEmits(['close', 'created'])
const { modal, closeModal, handleBackdropClick } = useModal()

const name = ref('')
const email = ref('')
const password = ref('')
const repeatPassword = ref('')
const role = ref('EDITOR')
const errorMessage = ref('')
const isSaving = ref(false)

async function createAdmin() {
  errorMessage.value = ''

  if (password.value !== repeatPassword.value) {
    errorMessage.value = 'Adgangskoderne er ikke ens'
    return
  }

  isSaving.value = true

  try {
    const response = await fetch(`${API_BASE_URL}/api/admin/admins`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.value.trim(),
        email: email.value.trim().toLowerCase(),
        password: password.value,
        role: role.value,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      errorMessage.value = data.message || 'Kontoen kunne ikke oprettes'
      return
    }

    emit('created')
    closeModal()
  } catch (error) {
    console.error('Fejl ved oprettelse af adminbruger:', error)
    errorMessage.value = 'Der kunne ikke oprettes forbindelse til serveren'
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <dialog
    ref="modal"
    class="modal opdater"
    aria-labelledby="add-admin-title"
    @click="handleBackdropClick"
    @close="emit('close')"
  >
    <button class="modalClose" type="button" aria-label="Luk" @click="closeModal">
      <img :src="closeIcon" alt="" />
    </button>

    <h2 id="add-admin-title">Tilføj adminbruger</h2>

    <form @submit.prevent="createAdmin">
      <label for="admin-name">Navn</label>
      <input id="admin-name" v-model="name" type="text" required maxlength="100" />

      <label for="admin-email">E-mail</label>
      <input id="admin-email" v-model="email" type="email" required maxlength="254" />

      <label for="admin-role">Rolle</label>
      <select id="admin-role" v-model="role" required>
        <option value="EDITOR">Editor</option>
        <option value="READ_ONLY_ADMIN">Read-only administrator</option>
      </select>

      <label for="admin-password">Midlertidig adgangskode</label>
      <input
        id="admin-password"
        v-model="password"
        type="password"
        autocomplete="new-password"
        required
      />

      <label for="admin-repeat-password">Gentag midlertidig adgangskode</label>
      <input
        id="admin-repeat-password"
        v-model="repeatPassword"
        type="password"
        autocomplete="new-password"
        required
      />

      <p v-if="errorMessage" class="errorMessage" role="alert">
        {{ errorMessage }}
      </p>

      <button type="submit" :disabled="isSaving">
        {{ isSaving ? 'Opretter...' : 'Opret konto' }}
      </button>
    </form>
  </dialog>
</template>
