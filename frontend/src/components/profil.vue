<script setup>
import { ref, watch } from 'vue'
import RedigerProfilModal from './redigerProfilModal.vue'
import SletKontoModal from './sletKontoModal.vue'

const showEditModal = ref(false)
const showDeleteModal = ref(false)
const selectedLifeStages = ref([])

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
        @click="toggleLifeStage('arbejdsliv')"
      >
        Arbejdsliv
      </button>

      <button
        type="button"
        :class="{ selected: selectedLifeStages.includes('familieliv') }"
        @click="toggleLifeStage('familieliv')"
      >
        Familieliv
      </button>

      <button
        type="button"
        :class="{ selected: selectedLifeStages.includes('senior') }"
        @click="toggleLifeStage('senior')"
      >
        Senior
      </button>

      <button
        type="button"
        :class="{ selected: selectedLifeStages.includes('parforhold-og-samliv') }"
        @click="toggleLifeStage('parforhold-og-samliv')"
      >
        Parforhold og samliv
      </button>
    </div>
    <hr />
    <h2>Konto indstillinger</h2>
    <div class="indstillinger">
      <div>
        <h3>Konto oplysninger</h3>
        <p>Navn: {{ props.user?.name || 'Ikke indlæst' }}</p>
        <p>E-mail: {{ props.user?.email || 'Ikke indlæst' }}</p>
        <button type="button" @click="showEditModal = true">Ret oplysninger</button>
      </div>
      <div>
        <h3>Slet konto</h3>
        <p>Kontoen slettes permanent og kan ikke genskabes, hvis du senere fortryder</p>
        <button type="button" @click="showDeleteModal = true">Slet konto</button>
      </div>
    </div>

    <RedigerProfilModal v-if="showEditModal" :user="props.user" @close="showEditModal = false" />

    <SletKontoModal v-if="showDeleteModal" @close="showDeleteModal = false" />
  </section>
</template>
