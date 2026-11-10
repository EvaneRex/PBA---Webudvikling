<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import TopicAccordion from './topicAccordion.vue'

const route = useRoute()

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3000'

const lifeStage = ref(null)
const loading = ref(true)
const errorMessage = ref('')
const openTopicId = ref(null)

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
    lifeStage.value = null
    openTopicId.value = null

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/life-stages/${encodeURIComponent(slug)}`,
        {
          signal: controller.signal,
        }
      )

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Livsfasen blev ikke fundet')
        }

        throw new Error('Kunne ikke hente information')
      }

      const result = await response.json()

      if (controller.signal.aborted) return

      lifeStage.value = result.data

      openTopicId.value = result.data.topics?.[0]?.id ?? null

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
  { immediate: true }
)
</script>

<template>
  <section class="life-stage">

    <RouterLink
      to="/dashboard"
      class="life-stage__back"
    >
      Dashboard / Livsfaser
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

    <template v-else-if="lifeStage">

      <header class="life-stage__header">
        <h1>{{ lifeStage.title }}</h1>

        <p v-if="lifeStage.description">
          {{ lifeStage.description }}
        </p>
      </header>

      <div
        v-if="lifeStage.topics?.length"
        class="life-stage__accordion"
      >

        <section
          v-for="topic in lifeStage.topics"
          :key="topic.id"
          class="life-stage__item"
        >

          <button
            :id="`topic-button-${topic.id}`"
            type="button"
            class="life-stage__toggle"
            :class="{
              'life-stage__toggle--open': openTopicId === topic.id
            }"
            :aria-expanded="openTopicId === topic.id"
            :aria-controls="`topic-panel-${topic.id}`"
            @click="toggleTopic(topic.id)"
          >
            <span>{{ topic.title }}</span>

            <span
              class="life-stage__arrow"
              :class="{
                'life-stage__arrow--open': openTopicId === topic.id
              }"
              aria-hidden="true"
            >
              <img src="../assets/Vector.svg" alt="">
            </span>
          </button>

          <div
            v-if="openTopicId === topic.id"
            :id="`topic-panel-${topic.id}`"
            class="life-stage__panel"
            role="region"
            :aria-labelledby="`topic-button-${topic.id}`"
          >

            <p v-if="topic.description">
              {{ topic.description }}
            </p>

            <article
              v-for="content in topic.contents || []"
              :key="content.id"
              class="life-stage__content"
            >
              <h2>{{ content.title }}</h2>

              <p class="life-stage__article-body">
                {{ content.body }}
              </p>
            </article>

            <div
                v-if="topic.children?.length"
                class="life-stage__subtopics"
                >
                <p class="life-stage__subtopics-label">
                    Underemner i {{ topic.title }}
                </p>

                <TopicAccordion
                    v-for="child in topic.children"
                    :key="child.id"
                    :topic="child"
                    :level="1"
                />
            </div>

            <p
              v-if="
                !topic.description &&
                !topic.contents?.length &&
                !topic.children?.length
              "
              class="life-stage__empty"
            >
              Der er endnu ikke tilføjet information til dette emne.
            </p>

          </div>

        </section>

      </div>

      <p v-else class="life-stage__message">
        Der er endnu ingen emner tilknyttet denne livsfase.
      </p>

    </template>

  </section>
</template>