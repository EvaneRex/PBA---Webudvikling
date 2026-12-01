<script setup>
import { API_BASE_URL } from '@/api.js'
import { ref, computed, onMounted, watch } from 'vue'
import { lifeStageIcons, categoryIcons } from '@/utils/icons.js'
import ChecklistAccordion from './ChecklistAccordion.vue'


const props = defineProps({
  isLoggedIn: {
    type: Boolean,
    default: false,
  },

  selectedLifeStages: {
    type: Array,
    default: () => [],
  },

  user: {
    type: Object,
    default: null,
  },
  activeTopics: {
    type: Array,
    default: () => [],
  },
})

const allLifeStages = ref([])
const isLoading = ref(true)
const errorMessage = ref('')

const checklists = ref([])
const checklistsLoading = ref(false)
const checklistError = ref('')

async function fetchLifeStages() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/life-stages`)

    if (!response.ok) {
      throw new Error('Kunne ikke hente livsfaser')
    }

    const result = await response.json()

    allLifeStages.value = Array.isArray(result) ? result : result.data || []
  } catch (error) {
    console.error('Fejl ved hentning af livsfaser:', error)

    errorMessage.value = 'Livsfaserne kunne ikke hentes.'
  } finally {
    isLoading.value = false
  }
}

const visibleLifeStages = computed(() => {
  if (!props.isLoggedIn) {
    return allLifeStages.value
  }

  const selectedSlugs = props.selectedLifeStages.map((lifeStage) =>
    typeof lifeStage === 'string' ? lifeStage : lifeStage.slug,
  )

  return allLifeStages.value.filter((lifeStage) => selectedSlugs.includes(lifeStage.slug))
})

const firstName = computed(() => {
  if (!props.isLoggedIn || !props.user?.name) {
    return ''
  }

  const name = props.user.name.trim().split(/\s+/)[0]

  return name.charAt(0).toLocaleUpperCase('da-DK') + name.slice(1).toLocaleLowerCase('da-DK')

})

async function fetchChecklists() {
  if (!props.isLoggedIn) {
    checklists.value = []
    return
  }

  checklistsLoading.value = true
  checklistError.value = ''

  try {
    const response = await fetch(`${API_BASE_URL}/api/me/checklists`, {
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error('Kunne ikke hente tjeklister')
    }

    const result = await response.json()
    checklists.value = result.data || []
  } catch (error) {
    console.error('Fejl ved hentning af tjeklister:', error)
    checklistError.value = 'Tjeklisterne kunne ikke hentes.'
  } finally {
    checklistsLoading.value = false
  }
}

function getLifeStageChecklist(lifeStageId) {
  return checklists.value.find(
    (checklist) => checklist.lifeStageId === lifeStageId,
  ) ?? null
}

function getTopicChecklist(topicId) {
  return checklists.value.find(
    (checklist) => checklist.topicId === topicId,
  ) ?? null
}

watch(
  () => [
    props.isLoggedIn,
    props.user?.id,
    JSON.stringify(props.selectedLifeStages),
    JSON.stringify(props.activeTopics.map((topic) => topic.id)),
  ],
  fetchChecklists,
  { immediate: true },
)

onMounted(fetchLifeStages)
</script>

<template>
  <section class="dashboard">
    <!-- HEADER -->
    <header class="dashboard-header">
      <span class="dashboard-eyebrow">
        {{ props.isLoggedIn ? 'DIN PERSONLIGE OVERBLIK' : 'ALLE LIVSFASER' }}
      </span>

      <h1>Hej{{ firstName ? ` ${firstName}` : '' }}</h1>

      <p v-if="props.isLoggedIn">Her er det vigtigste for dig, samlet ét sted.</p>

      <p v-else>
        Her er et overblik over alle livsfaser. Få mere information om dem, der passer til dig.
      </p>
    </header>

    <!-- LIVSFASER -->
    <section class="dashboard-life-stages">
      <p v-if="isLoading">Henter livsfaser...</p>

      <p v-else-if="errorMessage">
        {{ errorMessage }}
      </p>
      
      <div v-else-if="visibleLifeStages.length" class="life-stage-grid">
        <div
          v-for="lifeStage in visibleLifeStages"
          :key="lifeStage.id"
          class="dashboard-card-group"
        >
          <RouterLink
            :to="{
              name: 'lifeStage',
              params: { slug: lifeStage.slug },
            }"
            class="life-stage-card"
          >
            <div class="life-stage-card-header">
              <div class="life-stage-card-heading">
                <img
                    v-if="lifeStageIcons[lifeStage.slug]"
                    :src="lifeStageIcons[lifeStage.slug]"
                    alt=""
                    width="30px"
                    height="30px"
                    class="life-stage-card-icon"
                  />
                  
                  <h2>
                  {{ lifeStage.title }}
                </h2>
              </div>
                <span class="life-stage-arrow" aria-hidden="true"> ↗ </span>
            </div>

            <p>
              {{ lifeStage.description || `Find information om ${lifeStage.title.toLowerCase()}.` }}
            </p>
          </RouterLink>
          <ChecklistAccordion
            v-if="props.isLoggedIn && getLifeStageChecklist(lifeStage.id)"
            :checklist="getLifeStageChecklist(lifeStage.id)"
          />
        </div>
      </div>

      <p v-else-if="props.isLoggedIn">Du har endnu ikke valgt nogen livsfaser.</p>

      <p v-else>Der er endnu ingen livsfaser at vise.</p>
    </section>

    <section
      v-if="props.isLoggedIn && props.activeTopics.length"
      class="dashboard-active-topics"
    >
      <h2>Mine aktive emner</h2>

      <div class="life-stage-grid">
        <div
          v-for="topic in props.activeTopics"
          :key="topic.id"
          class="dashboard-card-group"
        >
          <RouterLink
            :to="{
              name: 'topicPage',
              params: { slug: topic.slug },
            }"
            class="life-stage-card"
          >
            <div class="life-stage-card-header">
              <div class="life-stage-card-heading">
                <img
                  v-if="categoryIcons[topic.slug]"
                  :src="categoryIcons[topic.slug]"
                  alt=""
                  width="30px"
                  height="30px"
                  class="life-stage-card-icon"
                />

                <h2>{{ topic.title }}</h2>
              </div>

              <span class="life-stage-arrow" aria-hidden="true">
                ↗
              </span>
            </div>

            <p>
              {{
                topic.description ||
                `Find information om ${topic.title.toLowerCase()}.`
              }}
            </p>
          </RouterLink>

          <ChecklistAccordion
            v-if="getTopicChecklist(topic.id)"
            :checklist="getTopicChecklist(topic.id)"
          />
      </div>
    </div>
  </section>
  </section>
</template>
