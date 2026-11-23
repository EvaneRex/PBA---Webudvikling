<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { API_BASE_URL } from '@/api.js'
import magnifyingGlassIcon from '../assets/magnifying-glass.svg'
import arrowIcon from '../assets/Vector.svg'
import { categoryIcons } from '@/utils/icons.js'
import ExpandTransition from './ExpandTransition.vue'
import bookmarkIcon from '../assets/bookmark.svg'
import plusIcon from "../assets/plus.svg"

// Emnerne skal senere komme fra backend
const props = defineProps({
  topics: {
    type: Array,
    default: () => [],
  },
  isLoggedIn: {
    type: Boolean,
    default: false,
  },

  bookmarks: {
    type: Array,
    default: () => [],
  },
  initialBookmark: {
    type: Object,
    default: null,
  },
  activeTopics: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['close', 'select-topic', 'bookmarks-changed', 'active-topics-changed', 'login-required'])

const modal = ref(null)
const searchInput = ref(null)
const searchQuery = ref('')
const searchResults = ref([])
const searchLoading = ref(false)
const searchError = ref('')
const topicHistory = ref([])
const expandedArticle = ref(null)
const expandedSubtopic = ref(null)
const subtopicArticles = ref([])
const loadingSubtopic = ref(false)
const subtopicError = ref('')

let subtopicRequest = 0
const bookmarkError = ref('')
const savingBookmarkId = ref(null)

const loadingTopic = ref(false)
const loadingArticle = ref(false)
const detailError = ref('')

const currentTopic = computed(() => {
  return topicHistory.value.at(-1) ?? null
})

const savingActiveTopic = ref(false)
const activeTopicError = ref('')

const isCurrentTopicActive = computed(() => {
  if (!currentTopic.value) return false

  return props.activeTopics.some(
    (topic) => topic.id === currentTopic.value.id,
  )
})

async function toggleActiveTopic() {
  if (!props.isLoggedIn) {
    emit('login-required')
    return
  }

  if (!currentTopic.value || savingActiveTopic.value) return

  savingActiveTopic.value = true
  activeTopicError.value = ''

  const topicId = currentTopic.value.id
  const wasActive = isCurrentTopicActive.value

  try {
    const response = await fetch(
      wasActive
        ? `${API_BASE_URL}/api/me/active-topics/${encodeURIComponent(topicId)}`
        : `${API_BASE_URL}/api/me/active-topics`,
      {
        method: wasActive ? 'DELETE' : 'POST',
        credentials: 'include',
        ...(!wasActive && {
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ topicId }),
        }),
      },
    )

    if (!response.ok) {
      throw new Error('Kunne ikke opdatere dashboardet')
    }

    emit('active-topics-changed')
    console.log('POST lykkedes – aktivt emne:', topicId)
  } catch (error) {
    console.error('Fejl ved aktivt emne:', error)
    activeTopicError.value = error.message
  } finally {
    savingActiveTopic.value = false
  }
}

// Filtrer emner efter brugerens søgning
const filteredTopics = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  if (!query) {
    return props.topics
  }

  return props.topics.filter((topic) => topic.title.toLowerCase().includes(query))
})

// Åbn modalen, når komponenten vises
onMounted(async () => {
  modal.value?.showModal()
  
  if (props.initialBookmark) {
    await openInitialBookmark()
  } else {
    searchInput.value?.focus()
  }
  })

function closeModal() {
  modal.value?.close()
}

async function selectTopic(topic) {
  loadingTopic.value = true
  detailError.value = ''
  expandedArticle.value = null
  subtopicRequest++
  expandedSubtopic.value = null
  subtopicArticles.value = []

  try {
    const response = await fetch(`${API_BASE_URL}/api/topics/${encodeURIComponent(topic.slug)}`)

    if (!response.ok) {
      throw new Error('Kunne ikke hente emnet')
    }

    const result = await response.json()

    topicHistory.value.push(result.data)
  } catch (error) {
    console.error(error)
    detailError.value = error.message
  } finally {
    loadingTopic.value = false
  }
}

function goBack() {
  topicHistory.value.pop()
  expandedArticle.value = null
  subtopicRequest++
  expandedSubtopic.value = null
  subtopicArticles.value = []
  detailError.value = ''
}

async function toggleArticle(content) {
  if (expandedArticle.value?.id === content.id) {
    expandedArticle.value = null
    return
  }

  loadingArticle.value = true
  detailError.value = ''

  try {
    const response = await fetch(`${API_BASE_URL}/api/contents/${encodeURIComponent(content.slug)}`)

    if (!response.ok) {
      throw new Error('Kunne ikke hente artiklen')
    }

    const result = await response.json()

    expandedArticle.value = result.data
  } catch (error) {
    console.error(error)
    detailError.value = error.message
  } finally {
    loadingArticle.value = false
  }
}

function isSubtopicSaved(subtopic) {
  if (!currentTopic.value) return false

  return props.bookmarks.some(
    (bookmark) =>
      bookmark.type === 'topic' &&
      bookmark.id === subtopic.id &&
      bookmark.category?.id === currentTopic.value.id,
  )
}

async function toggleSubtopicBookmark(subtopic) {
  if (!props.isLoggedIn) {
    emit('login-required')
    return
  }

  if (!currentTopic.value || savingBookmarkId.value) {
    return
  }

  const alreadySaved = isSubtopicSaved(subtopic)

  savingBookmarkId.value = subtopic.id
  bookmarkError.value = ''

  try {
    const response = await fetch(`${API_BASE_URL}/api/bookmarks`, {
      method: alreadySaved ? 'DELETE' : 'POST',
      credentials: 'include',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify({
        type: 'topic',
        id: subtopic.id,
        categoryId: currentTopic.value.id,
      }),
    })

    if (!response.ok) {
      throw new Error(alreadySaved ? 'Kunne ikke fjerne bogmærket' : 'Kunne ikke gemme bogmærket')
    }

    emit('bookmarks-changed')
  } catch (error) {
    console.error('Bogmærkefejl:', error)
    bookmarkError.value = error.message
  } finally {
    savingBookmarkId.value = null
  }
}

function formatArticleBody(body) {
  if (!body) return []

  return body
    .replace(/\s*•\s*/g, '\n• ')
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
}

async function collectArticles(topic, visited = new Set()) {
  if (visited.has(topic.slug)) return []

  visited.add(topic.slug)

  const response = await fetch(`${API_BASE_URL}/api/topics/${encodeURIComponent(topic.slug)}`)

  if (!response.ok) {
    throw new Error('Kunne ikke hente underemnet')
  }

  const result = await response.json()
  const data = result.data

  const nestedArticles = await Promise.all(
    (data.subtopics ?? []).map((child) => collectArticles(child, visited)),
  )

  return [...(data.articles ?? []), ...nestedArticles.flat()]
}

async function toggleSubtopic(topic) {
  if (expandedSubtopic.value?.id === topic.id) {
    subtopicRequest++
    expandedSubtopic.value = null
    subtopicArticles.value = []
    expandedArticle.value = null
    return
  }

  const requestId = ++subtopicRequest

  expandedSubtopic.value = topic
  expandedArticle.value = null
  subtopicArticles.value = []
  subtopicError.value = ''
  loadingSubtopic.value = true

  try {
    const articles = await collectArticles(topic)

    if (requestId !== subtopicRequest) return

    subtopicArticles.value = [...new Map(articles.map((article) => [article.id, article])).values()]

    if (subtopicArticles.value.length === 1) {
      await toggleArticle(subtopicArticles.value[0])
    }
  } catch (error) {
    if (requestId === subtopicRequest) {
      subtopicError.value = error.message
    }
  } finally {
    if (requestId === subtopicRequest) {
      loadingSubtopic.value = false
    }
  }
}

async function openInitialBookmark() {
  const bookmark = props.initialBookmark

  if (!bookmark) return

  if (bookmark.type !== 'topic') {
    detailError.value = 'Bogmærket er ikke et underemne.'
    return
  }

  try {
    const categorySlug = bookmark.category?.slug

    if (!categorySlug) {
      throw new Error('Bogmærket mangler en kategori')
    }

    const response = await fetch(
      `${API_BASE_URL}/api/topics/${encodeURIComponent(categorySlug)}`
    )

    if (!response.ok) {
      throw new Error('Kunne ikke hente kategorien')
    }

    const result = await response.json()
    const category = result.data

    topicHistory.value = [category]

    const subtopic = (category.subtopics ?? []).find(
      (item) => item.id === bookmark.id
    )

    if (!subtopic) {
      throw new Error('Kunne ikke finde det gemte underemne i kategorien')
    }

    await toggleSubtopic(subtopic)

  } catch (error) {
    console.error('Fejl ved åbning af bogmærke:', error)
    detailError.value = error.message
  }
}

watch(searchQuery, (value, oldValue, onCleanup) => {
  const query = value.trim()

  searchResults.value = []
  searchError.value = ''
  searchLoading.value = Boolean(query)
  expandedArticle.value = null

  if (!query) {
    return
  }

  const controller = new AbortController()

  const timeout = setTimeout(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/contents?q=${encodeURIComponent(query)}`, {
        signal: controller.signal,
      })

      if (!response.ok) {
        throw new Error('Kunne ikke gennemføre søgningen')
      }

      const result = await response.json()

      if (!controller.signal.aborted) {
        searchResults.value = result.data || []
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error(error)
        searchError.value = error.message
      }
    } finally {
      if (!controller.signal.aborted) {
        searchLoading.value = false
      }
    }
  }, 300)

  const loggingTimeout = setTimeout(async () => {
    if (query.length >= 3) {
      await fetch(`${API_BASE_URL}/api/contents?q=${encodeURIComponent(query)}&log=true`)
    }
  }, 800)

  onCleanup(() => {
    clearTimeout(timeout)
    clearTimeout(loggingTimeout)
    controller.abort()
  })
})
</script>

<template>
  <dialog
    ref="modal"
    class="search-modal"
    aria-labelledby="search-modal-title"
    @close="emit('close')"
  >
    <button v-if="currentTopic" type="button" class="search-modal__back" @click="goBack">←</button>

    <!-- HEADER -->
    <div class="search-modal__header">
      <div>
        <span class="search-modal__eyebrow"> Find information </span>

        <h2 id="search-modal-title">Hvad søger du efter?</h2>
      </div>

      <button
        type="button"
        class="search-modal__close"
        aria-label="Luk søgning"
        @click="closeModal"
      >
        &times;
      </button>
    </div>

    <!-- SØGEFELT -->
    <form v-if="!currentTopic" class="search-modal__form" role="search" @submit.prevent>
      <label for="search-input"> Søg efter information </label>

      <div class="search-modal__input-wrapper">
        <input
          id="search-input"
          ref="searchInput"
          v-model="searchQuery"
          type="search"
          placeholder="Søg efter information..."
          autocomplete="off"
        />
        <img :src="magnifyingGlassIcon" alt="" class="search-modal__input-icon" />
      </div>
    </form>

    <Transition name="modal-page" mode="out-in">
      <section v-if="!currentTopic" class="search-modal__topics">
        <h3>{{ searchQuery.trim() ? 'Søgeresultater' : 'Se overemner' }}</h3>
        <div v-if="searchQuery.trim()" class="search-modal__results">
          <p v-if="searchLoading">Søger efter information...</p>

          <p v-else-if="searchError" role="alert">
            {{ searchError }}
          </p>

          <p v-else-if="searchResults.length === 0">Ingen artikler matcher din søgning.</p>

          <div v-for="content in searchResults" :key="content.id" class="search-modal__result-item">
            <button
              type="button"
              class="search-modal__result"
              :aria-expanded="expandedArticle?.id === content.id"
              @click="toggleArticle(content)"
            >
              <span>{{ content.title }}</span>

              <img
                :src="arrowIcon"
                alt=""
                class="search-modal__chevron"
                :class="{
                  'search-modal__chevron--open': expandedArticle?.id === content.id,
                }"
              />
            </button>

            <!-- ARTIKELINDHOLD -->
            <div v-if="expandedArticle?.id === content.id" class="search-modal__article-content">
              <p v-if="expandedArticle.description">
                {{ expandedArticle.description }}
              </p>

              <div class="search-modal__article-body">
                <p
                  v-for="(paragraph, index) in formatArticleBody(expandedArticle.body)"
                  :key="index"
                  :class="{
                    'search-modal__article-bullet': paragraph.startsWith('•'),
                  }"
                >
                  {{ paragraph }}
                </p>
              </div>

              <div v-if="expandedArticle.sources?.length">
                <h4>Kilder</h4>

                <ul>
                  <li v-for="source in expandedArticle.sources" :key="source.url">
                    <a :href="source.url" target="_blank" rel="noopener noreferrer">
                      {{ source.title || source.url }}
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <!-- DYNAMISKE EMNER -->
        <ul
          v-if="!searchQuery.trim() && filteredTopics.length > 0"
          class="search-modal__topic-list"
        >
          <li v-for="topic in filteredTopics" :key="topic.id">
            <button type="button" class="search-modal__topic" @click="selectTopic(topic)">
              <span class="search-modal__category-label">
                <img
                  v-if="categoryIcons[topic.slug]"
                  :src="categoryIcons[topic.slug]"
                  alt=""
                  class="search-modal__category-icon"
                />

                <span>{{ topic.title }}</span>
              </span>

              <span class="search-modal__arrow" aria-hidden="true"> &rarr; </span>
            </button>
          </li>
        </ul>

        <!-- INGEN EMNER INDLÆST -->
        <p v-else-if="!searchQuery.trim() && props.topics.length === 0" class="search-modal__empty">
          Emnerne vises her, når de er hentet fra databasen.
        </p>

        <!-- INGEN RESULTATER -->
        <p v-else class="search-modal__empty">Ingen kategorier fundet.</p>
      </section>
      <section v-else class="search-modal__details">
       <div class="search-modal__details-heading">
        <div class="search-modal__category-title">
          <img
            v-if="categoryIcons[currentTopic.slug]"
            :src="categoryIcons[currentTopic.slug]"
            alt=""
            class="search-modal__category-icon"
          />

          <h3>{{ currentTopic.title }}</h3>
        </div>

        <button
          type="button"
          class="search-modal__dashboard-button"
          :class="{
            'search-modal__dashboard-button--active': isCurrentTopicActive,
          }"
          :disabled="savingActiveTopic"
          :aria-pressed="isCurrentTopicActive"
          @click="toggleActiveTopic"
        >
          <img :src="plusIcon" alt="" />

          <span>
            {{
              savingActiveTopic
                ? 'Gemmer...'
                : isCurrentTopicActive
                  ? 'Fjern fra dashboard'
                  : 'Tilføj til dashboard'
            }}
          </span>
        </button>
      </div>

      <p v-if="activeTopicError" role="alert">
        {{ activeTopicError }}
      </p>

        <p v-if="currentTopic.description">
          {{ currentTopic.description }}
        </p>

        <p v-if="detailError" role="alert">
          {{ detailError }}
        </p>
        <p v-if="bookmarkError" role="alert">
          {{ bookmarkError }}
        </p>

        <p v-if="loadingTopic">Henter underemne...</p>

        <!-- UNDEREMNER -->
        <div class="search-modal__subtopics">
          <div
            v-for="subtopic in currentTopic.subtopics"
            :key="subtopic.id"
            class="search-modal__subtopic-item"
          >
            <div class="search-modal__subtopic-row">
              <button
                type="button"
                class="search-modal__subtopic"
                :aria-expanded="expandedSubtopic?.id === subtopic.id"
                @click="toggleSubtopic(subtopic)"
              >
                <span>{{ subtopic.title }}</span>

                <img
                  :src="arrowIcon"
                  alt=""
                  class="search-modal__chevron"
                  :class="{
                    'search-modal__chevron--open': expandedSubtopic?.id === subtopic.id,
                  }"
                />
              </button>

              <button
                type="button"
                class="search-modal__bookmark"
                :class="{
                  'search-modal__bookmark--active': isSubtopicSaved(subtopic),
                }"
                :disabled="savingBookmarkId === subtopic.id"
                :aria-pressed="isSubtopicSaved(subtopic)"
                :aria-label="
                  isSubtopicSaved(subtopic)
                    ? `Fjern ${subtopic.title} fra bogmærker`
                    : `Gem ${subtopic.title} som bogmærke`
                "
                @click="toggleSubtopicBookmark(subtopic)"
              >
                <img :src="bookmarkIcon" alt="" />
              </button>
            </div>
            <ExpandTransition>
              <!-- FOLD UD -->
              <div
                v-if="expandedSubtopic?.id === subtopic.id"
                class="search-modal__subtopic-content"
              >
                <p v-if="loadingSubtopic">Henter information...</p>

                <p v-else-if="subtopicError" role="alert">
                  {{ subtopicError }}
                </p>

                <p v-else-if="subtopicArticles.length === 0">
                  Der er endnu ingen artikler under emnet.
                </p>

                <template v-else>
                  <div v-for="content in subtopicArticles" :key="content.id">
                    <button
                      v-if="subtopicArticles.length > 1"
                      type="button"
                      class="search-modal__article-toggle"
                      :aria-expanded="expandedArticle?.id === content.id"
                      @click="toggleArticle(content)"
                    >
                      <span>{{ content.title }}</span>

                      <img
                        :src="arrowIcon"
                        alt=""
                        class="search-modal__chevron"
                        :class="{
                          'search-modal__chevron--open': expandedArticle?.id === content.id,
                        }"
                      />
                    </button>

                    <div
                      v-if="expandedArticle?.id === content.id"
                      class="search-modal__article-content"
                    >
                      <div class="search-modal__article-body">
                        <p
                          v-for="(paragraph, index) in formatArticleBody(expandedArticle.body)"
                          :key="index"
                          :class="{
                            'search-modal__article-bullet': paragraph.startsWith('•'),
                          }"
                        >
                          {{ paragraph }}
                        </p>
                      </div>

                      <div v-if="expandedArticle.sources?.length">
                        <h4>Kilder</h4>

                        <ul>
                          <li v-for="source in expandedArticle.sources" :key="source.url">
                            <a :href="source.url" target="_blank" rel="noopener noreferrer">
                              {{ source.title || source.url }}
                            </a>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </template>
              </div>
            </ExpandTransition>
          </div>
        </div>

        <!-- ARTIKLER -->
        <div class="search-modal__articles">
          <ExpandTransition>
            <div
              v-for="content in currentTopic.articles"
              :key="content.id"
              class="search-modal__article"
            >
              <button
                type="button"
                class="search-modal__article-toggle"
                :aria-expanded="expandedArticle?.id === content.id"
                :disabled="loadingArticle"
                @click="toggleArticle(content)"
              >
                <span>{{ content.title }}</span>

                <img
                  :src="arrowIcon"
                  alt=""
                  class="search-modal__chevron"
                  :class="{
                    'search-modal__chevron--open': expandedArticle?.id === content.id,
                  }"
                />
              </button>

              <!-- ARTIKELINDHOLD -->
              <div v-if="expandedArticle?.id === content.id" class="search-modal__article-content">
                <p v-if="expandedArticle.description">
                  {{ expandedArticle.description }}
                </p>

                <div class="search-modal__article-body">
                  <p
                    v-for="(paragraph, index) in formatArticleBody(expandedArticle.body)"
                    :key="index"
                    :class="{
                      'search-modal__article-bullet': paragraph.startsWith('•'),
                    }"
                  >
                    {{ paragraph }}
                  </p>
                </div>

                <div v-if="expandedArticle.sources?.length">
                  <h4>Kilder</h4>

                  <ul>
                    <li v-for="source in expandedArticle.sources" :key="source.url">
                      <a :href="source.url" target="_blank" rel="noopener noreferrer">
                        {{ source.title }}
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </ExpandTransition>
        </div>

        <p v-if="!currentTopic.subtopics?.length && !currentTopic.articles?.length">
          Der er endnu ikke information under dette emne.
        </p>
      </section>
    </Transition>
  </dialog>
</template>
