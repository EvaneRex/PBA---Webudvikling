
<script setup>
import { API_BASE_URL } from '@/api.js'
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import TopicAccordion from './topicAccordion.vue'
import ExpandTransition from './ExpandTransition.vue'

const props = defineProps({
  isLoggedIn: {
    type: Boolean,
    default: false,
  },
  activeTopics: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits([
  'active-topics-changed',
  'login-required',
])

const route = useRoute()

const topic = ref(null)
const loading = ref(true)
const errorMessage = ref('')
const saveError = ref('')
const saving = ref(false)
const openTopicId = ref(null)

const isActive = computed(() =>
  props.activeTopics.some((item) => item.id === topic.value?.id)
)

function toggleTopic(topicId) {
  openTopicId.value =
    openTopicId.value === topicId ? null : topicId
}


watch(
  () => route.params.slug,
  async (slug, oldSlug, onCleanup) => {
    const controller = new AbortController()

    onCleanup(() => controller.abort())

    loading.value = true
    errorMessage.value = ''
    topic.value = null
    openTopicId.value = null

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/topics/${encodeURIComponent(slug)}/tree`,
        { signal: controller.signal },
      )

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Emnet blev ikke fundet')
        }

        throw new Error('Kunne ikke hente emnet')
      }

      const result = await response.json()

      if (controller.signal.aborted) return

      topic.value = result.data
      openTopicId.value = result.data.children?.[0]?.id ?? null
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error(error)
        errorMessage.value = error.message
      }
    } finally {
      if (!controller.signal.aborted) {
        loading.value = false
      }
    }
  },
  { immediate: true },
)
</script>

<template>
  <section class="life-stage topic-page">
    <RouterLink to="/dashboard" class="life-stage__back">
      Dashboard / Emner
    </RouterLink>

    <p v-if="loading" class="life-stage__message">
      Henter information...
    </p>

    <p
      v-else-if="errorMessage"
      class="life-stage__message"
      role="alert"
    >
      {{ errorMessage }}
    </p>

    <template v-else-if="topic">
      <header class="life-stage__header">
        <div class="topic-page__header-row">
          <div>
            <h1>{{ topic.title }}</h1>

            <p v-if="topic.description">
              {{ topic.description }}
            </p>
          </div>
        </div>

        <p v-if="saveError" role="alert">
          {{ saveError }}
        </p>
      </header>

      <!-- ARTIKLER DIREKTE UNDER EMNET -->
      <div
        v-if="topic.contents?.length"
        class="life-stage__accordion"
      >
        <article
          v-for="content in topic.contents"
          :key="content.id"
          class="life-stage__content"
        >
          <h2>{{ content.title }}</h2>

          <p class="life-stage__article-body">
            {{ content.body }}
          </p>
        </article>
      </div>

      <!-- UNDEREMNER -->
      <div
        v-if="topic.children?.length"
        class="life-stage__accordion"
      >
        <section
          v-for="child in topic.children"
          :key="child.id"
          class="life-stage__item"
        >
          <button
            :id="`topic-button-${child.id}`"
            type="button"
            class="life-stage__toggle"
            :class="{
              'life-stage__toggle--open': openTopicId === child.id,
            }"
            :aria-expanded="openTopicId === child.id"
            :aria-controls="`topic-panel-${child.id}`"
            @click="toggleTopic(child.id)"
          >
            <span>{{ child.title }}</span>

            <span
              class="life-stage__arrow"
              :class="{
                'life-stage__arrow--open': openTopicId === child.id,
              }"
              aria-hidden="true"
            >
              <img src="../assets/Vector.svg" alt="" />
            </span>
          </button>

          <ExpandTransition>
            <div
              v-if="openTopicId === child.id"
              :id="`topic-panel-${child.id}`"
              class="life-stage__panel"
              role="region"
              :aria-labelledby="`topic-button-${child.id}`"
            >
              <p v-if="child.description">
                {{ child.description }}
              </p>

              <article
                v-for="content in child.contents || []"
                :key="content.id"
                class="life-stage__content"
              >
                <h2>{{ content.title }}</h2>

                <p class="life-stage__article-body">
                  {{ content.body }}
                </p>
              </article>

              <div
                v-if="child.children?.length"
                class="life-stage__subtopics"
              >
                <p class="life-stage__subtopics-label">
                  Underemner i {{ child.title }}
                </p>

                <TopicAccordion
                  v-for="nested in child.children"
                  :key="nested.id"
                  :topic="nested"
                  :level="1"
                />
              </div>

              <p
                v-if="
                  !child.description &&
                  !child.contents?.length &&
                  !child.children?.length
                "
                class="life-stage__empty"
              >
                Der er endnu ikke tilføjet information til dette emne.
              </p>
            </div>
          </ExpandTransition>
        </section>
      </div>

      <p
        v-if="!topic.contents?.length && !topic.children?.length"
        class="life-stage__message"
      >
        Der er endnu ikke tilføjet information til dette emne.
      </p>
    </template>
  </section>
</template>
