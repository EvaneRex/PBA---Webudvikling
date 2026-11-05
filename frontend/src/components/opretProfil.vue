<script setup>
import { ref } from 'vue'
const name = ref('')
const email = ref('')
const password = ref('')
const repeatPassword = ref('')
const selectedLifeStage = ref('')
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

function nextStep() {
  if (!name.value || !email.value || !password.value || password.value !== repeatPassword.value) {
    return
  }
  step.value = 2
}
</script>

<template>
  <dialog open class="modalOpret">
    <form @submit.prevent="createUser">
      <template v-if="step === 1">
        <h2>Opret profil</h2>
        <p>
          Opret en profil for at tilgå en mere personlig oplevelse. Indtast Navn, email og
          adgangskode. Vælg derefter en livsfase der passer dig.
        </p>

        <input v-model="name" type="text" placeholder="Navn" required />
        <input v-model="email" type="email" placeholder="Email" required />
        <input v-model="password" type="password" placeholder="Adgangskode" required />
        <input v-model="repeatPassword" type="password" placeholder="Gentag adgangskode" required />

        <button type="button" @click="nextStep">Videre</button>
      </template>

      <template v-else>
        <h2>Valg af livsfase</h2>
        <p>
          Opret en profil for at tilgå en mere personlig oplevelse. Indtast Navn, email og
          adgangskode. Vælg derefter en livsfase der passer dig.
        </p>

        <div>
          <button
            type="button"
            :class="{ selected: selectedLifeStage === 'studieliv' }"
            @click="selectedLifeStage = 'studieliv'"
          >
            Studieliv
          </button>

          <button
            type="button"
            :class="{ selected: selectedLifeStage === 'arbejdsliv' }"
            @click="selectedLifeStage = 'arbejdsliv'"
          >
            Arbejdsliv
          </button>

          <button
            type="button"
            :class="{ selected: selectedLifeStage === 'familieliv' }"
            @click="selectedLifeStage = 'familieliv'"
          >
            Familieliv
          </button>

          <button
            type="button"
            :class="{ selected: selectedLifeStage === 'senior' }"
            @click="selectedLifeStage = 'senior'"
          >
            Senior
          </button>

          <button
            type="button"
            :class="{ selected: selectedLifeStage === 'Parforhold og samliv' }"
            @click="selectedLifeStage = 'parforhold og samliv'"
          >
            Parforhold og samliv
          </button>
        </div>

        <button type="submit">Opret profil</button>
      </template>
    </form>
  </dialog>
</template>
