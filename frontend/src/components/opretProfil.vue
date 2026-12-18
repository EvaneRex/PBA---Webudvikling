<script setup>
import { API_BASE_URL } from '@/api.js'
import { ref } from 'vue'
import closeIcon from '../assets/close.svg'
import { useModal } from '@/composables/useModal'

const name = ref('')
const email = ref('')
const password = ref('')
const repeatPassword = ref('')
const selectedLifeStages = ref([])
const errorMessage = ref('')
const step = ref(1)
const emit = defineEmits(['user-created', 'close'])
const successMessage = ref('')
const { modal, closeModal, handleBackdropClick } = useModal()

async function createUser() {
  errorMessage.value = ''

  if (password.value !== repeatPassword.value) {
    errorMessage.value = 'Adgangskoderne er ikke ens'
    return
  }

  if (selectedLifeStages.value.length === 0) {
    errorMessage.value = 'Vælg mindst én livsfase'
    return
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: name.value,
        email: email.value.trim().toLowerCase(),
        password: password.value,
        lifeStages: selectedLifeStages.value,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      errorMessage.value = data.message || 'Brugeren kunne ikke oprettes'
      return
    }

    successMessage.value = 'Din bruger er oprettet'
    step.value = 3
  } catch (error) {
    console.error(error)
    errorMessage.value = 'Der kunne ikke oprettes forbindelse til serveren'
  }
}

function nextStep() {
  errorMessage.value = ''

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  const passwordRegex = /^(?=.*[a-zæøå])(?=.*[A-ZÆØÅ])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/
  const nameRegex = /^[\p{L}\p{M} .'-]+$/u

  if (!name.value.trim()) {
    errorMessage.value = 'Indtast dit navn'
    return
  }

  if (
    name.value.trim().length < 2 ||
    name.value.trim().length > 100 ||
    !nameRegex.test(name.value.trim())
  ) {
    errorMessage.value = 'Navnet indeholder ugyldige tegn'
    return
  }

  if (!emailRegex.test(email.value.trim())) {
    errorMessage.value = 'Indtast en gyldig email'
    return
  }

  if (!passwordRegex.test(password.value)) {
    errorMessage.value =
      'Adgangskoden skal have mindst 8 tegn, stort og lille bogstav, et tal og et specialtegn'
    return
  }

  if (password.value !== repeatPassword.value) {
    errorMessage.value = 'Adgangskoderne er ikke ens'
    return
  }

  step.value = 2
}

function toggleLifeStage(lifeStage) {
  if (selectedLifeStages.value.includes(lifeStage)) {
    selectedLifeStages.value = selectedLifeStages.value.filter((selected) => selected !== lifeStage)
  } else {
    selectedLifeStages.value.push(lifeStage)
  }
}

function pressFeedback(event) {
  event.currentTarget.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(0.94)' },
      { transform: 'scale(1)' },
    ],
    {
      duration: 300,
      easing: 'ease-in-out',
    },
  )
}
</script>

<template>
  <dialog ref="modal" class="modalOpret modal" @click="handleBackdropClick" @close="emit('close')">
    <button class="modalClose" type="button" aria-label="Luk" @click="closeModal">
      <img :src="closeIcon" alt="" />
    </button>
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

        <p v-if="errorMessage" class="errorMessage" role="alert">
          {{ errorMessage }}
        </p>

        <button type="button" @click="nextStep">Videre</button>
      </template>

      <template v-else-if="step === 2">
        <button type="button" class="backLink" @click="step = 1">Tilbage til oplysninger</button>

        <h2>Valg af livsfase</h2>
        <p>
          Vælg mindst en livsfase, for at få information der passer til hvor du er i livet. Du kan
          stadig finde information der er inde under de andre livsfaser via søgefeltet.
        </p>

        <div class="livsfaserOpret">
          <button
            type="button"
            :class="{ selected: selectedLifeStages.includes('studerende') }"
            @click="pressFeedback($event); toggleLifeStage('studerende')"
          >
            Studieliv
          </button>

          <button
            type="button"
            :class="{ selected: selectedLifeStages.includes('arbejdsliv') }"
            @click="pressFeedback($event); toggleLifeStage('arbejdsliv')"
          >
            Arbejdsliv
          </button>

          <button
            type="button"
            :class="{ selected: selectedLifeStages.includes('familieliv') }"
            @click="pressFeedback($event); toggleLifeStage('familieliv')"
          >
            Familieliv
          </button>

          <button
            type="button"
            :class="{ selected: selectedLifeStages.includes('senior') }"
            @click="pressFeedback($event); toggleLifeStage('senior')"
          >
            Senior
          </button>

          <button
            type="button"
            :class="{ selected: selectedLifeStages.includes('parforhold-og-samliv') }"
            @click="pressFeedback($event); toggleLifeStage('parforhold-og-samliv')"
          >
            Parforhold og samliv
          </button>
        </div>

        <p v-if="errorMessage" class="errorMessage">
          {{ errorMessage }}
        </p>

        <button type="submit">Opret profil</button>
      </template>

      <template v-else-if="step === 3">
        <h2>Bruger oprettet</h2>

        <p>{{ successMessage }}</p>

        <button type="button" @click="emit('user-created')">Gå til login</button>
      </template>
    </form>
  </dialog>
</template>
