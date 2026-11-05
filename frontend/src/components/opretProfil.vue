<script setup>
import { ref } from 'vue'
const name = ref('')
const email = ref('')
const password = ref('')
const repeatPassword = ref('')
const errorMessage = ref('')

async function createUser() {
  errorMessage.value = ''

  if (password.value !== repeatPassword.value) {
    errorMessage.value = 'Adgangskoderne er ikke ens'
    return
  }

  const response = await fetch('http://localhost:3000/api/users', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: name.value,
      email: email.value,
      password: password.value,
    }),
  })

  if (!response.ok) {
    errorMessage.value = 'Brugeren kunne ikke oprettes'
    return
  }

  console.log(await response.json())
}
</script>

<template>
  <dialog open>
    <form @submit.prevent="createUser">
      <input v-model="name" type="text" placeholder="Navn" required />
      <input v-model="email" type="email" placeholder="Email" required />
      <input v-model="password" type="password" placeholder="Adgangskode" required />
      <input v-model="repeatPassword" type="password" placeholder="Gentag adgangskode" required />

      <p v-if="errorMessage">{{ errorMessage }}</p>

      <button type="submit">Opret bruger</button>
    </form>
  </dialog>
</template>
