<script setup>
import { API_BASE_URL } from '@/api.js'
import { ref, watch } from 'vue'
import RedigerProfilModal from './redigerProfilModal.vue'
import SletKontoModal from './sletKontoModal.vue'

const emit = defineEmits(['life-stages-updated', 'profile-updated', 'account-deleted'])
const showEditModal = ref(false)
const showDeleteModal = ref(false)
const selectedLifeStages = ref([])
const isSaving = ref(false)
const saveError = ref('')
const profileMessage = ref('')

const props = defineProps({
  user: {
    type: Object,
    default: null,
  },
})

watch(
  () => props.user,
  (user) => {
    selectedLifeStages.value = user?.lifeStages?.map((lifeStage) => lifeStage.slug) || []
  },
  { immediate: true },
)

function toggleLifeStage(lifeStage) {
  if (selectedLifeStages.value.includes(lifeStage)) {
    selectedLifeStages.value = selectedLifeStages.value.filter((selected) => selected !== lifeStage)
  } else {
    selectedLifeStages.value.push(lifeStage)
  }

  saveLifeStages()
}

async function saveLifeStages() {
  isSaving.value = true
  saveError.value = ''

  try {
    const response = await fetch(`${API_BASE_URL}/api/me/life-stages`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        lifeStages: selectedLifeStages.value,
      }),
    })

    if (!response.ok) {
      throw new Error('Livsfaserne kunne ikke gemmes')
    }

    emit('life-stages-updated')
  } catch (error) {
    console.error(error)
    saveError.value = 'Livsfaserne kunne ikke gemmes'
  } finally {
    isSaving.value = false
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

let profileMessageTimeout

function handleProfileUpdated() {
  profileMessage.value = 'Dine oplysninger er opdateret'
  emit('profile-updated')

  clearTimeout(profileMessageTimeout)

  profileMessageTimeout = setTimeout(() => {
    profileMessage.value = ''
  }, 3000)
}

function handleAccountDeleted() {
  showDeleteModal.value = false
  emit('account-deleted')
}
</script>

<template>
  <section class="profil">
    <div>
      <h1>Min profil</h1>
      <p>Her kan du ændre livsfaser, samt ændre kontoindstillinger</p>
    </div>
    <hr />
    <h2>Livsfaser</h2>
    <div class="livsfaserOpret">
      <button
        type="button"
        :class="{ selected: selectedLifeStages.includes('studerende') }"
        @click="toggleLifeStage('studerende')"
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
      <p></p>
    </div>
    <p v-if="isSaving">Gemmer...</p>
    <p v-else-if="saveError" class="errorMessage">
      {{ saveError }}
    </p>
    <hr />
    <h2>Konto indstillinger</h2>
    <div class="indstillinger">
      <div>
        <h3>Konto oplysninger</h3>
        <p>Navn: {{ props.user?.name || 'Ikke indlæst' }}</p>
        <p>E-mail: {{ props.user?.email || 'Ikke indlæst' }}</p>
        <p v-if="profileMessage" class="successMessage">
          {{ profileMessage }}
        </p>
        <button type="button" @click="showEditModal = true">
          <span class="button-icon edit-icon" aria-hidden="true"></span>
          Ret oplysninger
        </button>
      </div>
      <div>
        <h3>Slet konto</h3>
        <p>Kontoen slettes permanent og kan ikke genskabes, hvis du senere fortryder</p>
        <button type="button" @click="showDeleteModal = true">
          <span class="button-icon bin-icon" aria-hidden="true"></span>
          Slet konto
        </button>
      </div>
    </div>

    <RedigerProfilModal
      v-if="showEditModal"
      :user="props.user"
      @close="showEditModal = false"
      @profile-updated="handleProfileUpdated"
    />

    <SletKontoModal
      v-if="showDeleteModal"
      @close="showDeleteModal = false"
      @account-deleted="handleAccountDeleted"
    />
  </section>
</template>
