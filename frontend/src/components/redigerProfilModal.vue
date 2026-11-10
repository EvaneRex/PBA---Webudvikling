<script setup>
import { ref } from 'vue'
import closeIcon from '../assets/close.svg'

const props = defineProps({
  user: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['close'])

const name = ref(props.user?.name ?? '')
const email = ref(props.user?.email ?? '')
const newPassword = ref('')
const repeatPassword = ref('')
</script>

<template>
  <dialog open class="modal">
    <button type="button" aria-label="Luk" @click="emit('close')">
      <img :src="closeIcon" alt="" />
    </button>

    <h2>Rediger dine oplysninger</h2>

    <form @submit.prevent>
      <label for="name">Navn</label>
      <input id="name" v-model="name" type="text" required />

      <label for="email">Email</label>
      <input id="email" v-model="email" type="email" required />

      <label for="new-password">Ny adgangskode</label>
      <input id="new-password" v-model="newPassword" type="password" />

      <label for="repeat-password">Gentag ny adgangskode</label>
      <input id="repeat-password" v-model="repeatPassword" type="password" />

      <button type="submit">Gem ændringer</button>
    </form>
  </dialog>
</template>
