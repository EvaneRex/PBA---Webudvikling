<script setup>
import { ref, computed } from 'vue'
import closeIcon from '../assets/close.svg'
import { API_BASE_URL } from '../api.js'
import { useModal } from '@/composables/useModal'

const props = defineProps({
  user: {
    type: Object,
    default: null,
  },
})
const emit = defineEmits(['profile-updated', 'close'])
const name = ref(props.user?.name ?? '')
const email = ref(props.user?.email ?? '')
const newPassword = ref('')
const repeatPassword = ref('')
const currentPassword = ref('')
const errorMessage = ref('')
const successMessage = ref('')
const { modal, closeModal, handleBackdropClick } = useModal()
const normalizedEmail = computed(() => email.value.trim().toLowerCase())

async function updateProfile() {
  errorMessage.value = ''
  successMessage.value = ''

  const emailChanged = normalizedEmail.value !== props.user.email
  const passwordChanged = Boolean(newPassword.value)

  // Email eller adgangskode ændring skal kræve adgangskode bekræftelse
  if ((emailChanged || passwordChanged) && !currentPassword.value) {
    errorMessage.value = 'Indtast din nuværende adgangskode'
    return
  }

  if (newPassword.value && !currentPassword.value) {
    errorMessage.value = 'Indtast din nuværende adgangskode'
    return
  }

  if (newPassword.value !== repeatPassword.value) {
    errorMessage.value = 'De nye adgangskoder er ikke ens'
    return
  }

  const response = await fetch(`${API_BASE_URL}/api/me`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({
      name: name.value,
      email: normalizedEmail.value,
      currentPassword: currentPassword.value,
      newPassword: newPassword.value,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    errorMessage.value = data.message || 'Oplysningerne kunne ikke gemmes'
    return
  }

  emit('profile-updated', data)
  closeModal()
}
</script>

<template>
  <dialog ref="modal" class="modal opdater" @click="handleBackdropClick" @close="emit('close')">
    <button class="modalClose" type="button" aria-label="Luk" @click="closeModal">
      <img :src="closeIcon" alt="" />
    </button>

    <h2>Rediger dine oplysninger</h2>

    <form @submit.prevent="updateProfile">
      <label for="name">Navn</label>
      <input id="name" v-model="name" type="text" required />

      <label for="email">Email</label>
      <input id="email" v-model="email" type="email" required />

      <label for="new-password">Ny adgangskode</label>
      <input id="new-password" v-model="newPassword" type="password" />

      <label for="repeat-password">Gentag ny adgangskode</label>
      <input id="repeat-password" v-model="repeatPassword" type="password" />

      <!--Kun synlig ved ændringer i email eller adgangskode, kan være det skal laves om så det minder om opret profil-->
      <div v-if="normalizedEmail !== props.user?.email || newPassword">
        <hr />
        <p>Bekræft din nuværende adgangskode for at ændre email eller adgangskode.</p>

        <label for="current-password">Nuværende adgangskode</label>
        <input
          id="current-password"
          v-model="currentPassword"
          type="password"
          autocomplete="current-password"
        />
        <p v-if="errorMessage" class="errorMessage" role="alert">
          {{ errorMessage }}
        </p>
      </div>

      <button type="submit">Gem ændringer</button>
    </form>
  </dialog>
</template>
