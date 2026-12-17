<script setup>
import { ref, computed, onMounted } from 'vue'
import { API_BASE_URL } from '@/api.js'
import { categoryIcons, lifeStageIcons } from '@/utils/icons.js'
import ArticleBody from '../ArticleBody.vue'
import AdminArticleForm from './AdminArticleForm.vue'

const groups = ref([])
const searchQuery = ref('')
const selectedGroupId = ref(null)
const article = ref(null)
const loading = ref(true)
const articleLoading = ref(false)
const errorMessage = ref('')
const articleError = ref('')
const isEditing = ref(false)
const savedMessage = ref('')
let articleRequest = 0
const isCreating = ref(false)

const lifeStageGroups = computed(() => groups.value.filter((group) => group.kind === 'stage'))
const categoryGroups = computed(() => groups.value.filter((group) => group.kind === 'topic'))
const otherGroups = computed(() => groups.value.filter((group) => group.kind === 'unassigned'))

const selectedGroup = computed(() =>
  groups.value.find((group) => group.id === selectedGroupId.value) || null
)

const query = computed(() => searchQuery.value.trim().toLocaleLowerCase('da-DK'))

const searchResults = computed(() => {
  if (!query.value) return []

  // Vi søger kun på de tilknyttede emners titler, ikke på artikelindholdet.
  return groups.value.flatMap((group) =>
    group.articles
      .filter((item) =>
        item.topicTitles.some((title) => title.toLocaleLowerCase('da-DK').includes(query.value))
      )
      .map((item) => ({ ...item, groupTitle: group.title }))
  )
})

const visibleArticles = computed(() =>
  query.value ? searchResults.value : selectedGroup.value?.articles || []
)

const articleCount = computed(() =>
  groups.value.reduce((sum, group) => sum + group.articles.length, 0)
)

async function loadArticles() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await fetch(`${API_BASE_URL}/api/admin/articles`, {
      credentials: 'include',
    })
    if (!response.ok) throw new Error('Artikeloversigten kunne ikke hentes.')
    const result = await response.json()
    groups.value = result.data
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}

function selectGroup(group) {
  isEditing.value = false
  savedMessage.value = ''
  articleRequest++
  selectedGroupId.value = group.id
  searchQuery.value = ''
  article.value = null
  articleLoading.value = false
  articleError.value = ''
}

function backToOverview() {
  isEditing.value = false
  savedMessage.value = ''
  articleRequest++
  selectedGroupId.value = null
  article.value = null
  articleLoading.value = false
  articleError.value = ''
  searchQuery.value = ''
}

function closeArticle() {
  isEditing.value = false
  savedMessage.value = ''
  articleRequest++
  article.value = null
  articleLoading.value = false
  articleError.value = ''
}

async function openArticle(id) {
  isEditing.value = false
  savedMessage.value = ''
  const request = ++articleRequest
  article.value = null
  articleError.value = ''
  articleLoading.value = true

  try {
    const response = await fetch(`${API_BASE_URL}/api/admin/articles/${encodeURIComponent(id)}`, {
      credentials: 'include',
    })
    if (!response.ok) throw new Error('Artiklen kunne ikke hentes.')
    const result = await response.json()
    if (request === articleRequest) article.value = result.data
  } catch (error) {
    if (request === articleRequest) articleError.value = error.message
  } finally {
    if (request === articleRequest) articleLoading.value = false
  }
}

function openCreate() {
  backToOverview()
  isCreating.value = true
}

async function handleArticleSaved(id) {
  isEditing.value = false
  isCreating.value = false
  await Promise.all([loadArticles(), openArticle(id)])
  savedMessage.value = 'Artiklen er gemt.'
}

onMounted(loadArticles)
</script>

<template>
  <section class="admin-articles">
    <!-- HEADER -->
    <RouterLink
    to="/admin-dashboard"
    class="articles-dashboard-back"
    >
    <span aria-hidden="true">←</span>
    Tilbage til dashboard
    </RouterLink>

    <header class="articles-header">
    <div class="articles-heading">
        <h1>Artikeladministration</h1>

        <p>
        Find artikler efter livsfase, overemne eller underemnets titel.
        </p>

        <small v-if="!loading && !errorMessage">
        {{ articleCount }} unikke artikler
        </small>
    </div>

    <div class="articles-toolbar">
        <div class="articles-search">
        <input
            id="article-search"
            v-model="searchQuery"
            type="search"
            aria-label="Søg på underemnets titel"
            placeholder="Søg efter underemne..."
            :disabled="loading || isEditing || isCreating"
            @input="closeArticle"
        />
        </div>

        <button
        type="button"
        class="articles-button"
        :disabled="loading || isEditing || isCreating"
        @click="loadArticles"
        >
        Opdatér oversigt
        </button>
        <button
        v-if="
          !selectedGroup &&
          !query &&
          !article &&
          !isCreating &&
          !articleLoading &&
          !loading &&
          !errorMessage
        "
        type="button"
        class="articles-button"
        @click="openCreate"
      >
        + Opret artikel
      </button>
    </div>
    </header>
    <hr />

    <!-- LOADING OG FEJL -->
    <p v-if="loading" role="status">
      Henter artikler...
    </p>

    <p v-else-if="errorMessage" role="alert">
      {{ errorMessage }}
    </p>

    <template v-else>
       <AdminArticleForm
        v-if="isCreating"
        key="create"
        mode="create"
        @cancel="isCreating = false"
        @saved="handleArticleSaved"
      />
      <!-- ARTIKELVISNING -->
      <template v-else-if="articleLoading || article || articleError">
        <button
          v-if="!isEditing"
          type="button"
          class="articles-back-link"
          aria-label="Tilbage til artikler"
          title="Tilbage til artikler"
          @click="closeArticle"
        >
          ← Tilbage til artikler
        </button>

        <p v-if="articleLoading" role="status">
          Henter artikel...
        </p>

        <p v-else-if="articleError" role="alert">
          {{ articleError }}
        </p>

        <!-- REDIGERING -->
        <AdminArticleForm
          v-else-if="isEditing && article"
          :key="article.id"
          :article="article"
          @cancel="isEditing = false"
          @saved="handleArticleSaved"
        />

        <!-- FORHÅNDSVISNING -->
        <article v-else class="article-preview">
          <p
            v-if="savedMessage"
            class="article-saved-message"
            role="status"
          >
            {{ savedMessage }}
          </p>

          <header class="article-preview-header">
            <h2>{{ article.title }}</h2>

            <div class="article-preview-actions">
              <span
                class="article-publication"
                :class="{
                  'article-publication--draft': !article.published,
                }"
              >
                {{ article.published ? 'Publiceret' : 'Kladde' }}
              </span>

              <button
                type="button"
                class="articles-button"
                @click="isEditing = true"
              >
                Redigér artikel
              </button>
            </div>
          </header>

          <p v-if="article.description" class="article-description">
            {{ article.description }}
          </p>

          <ArticleBody :body="article.body" :body-format="article.bodyFormat" />

          <!-- KILDER -->
          <section
            v-if="article.sources.length"
            class="article-sources"
          >
            <h3>Kilder</h3>

            <ul>
              <li
                v-for="source in article.sources"
                :key="source.id"
              >
                {{ source.title }} – {{ source.url }}
              </li>
            </ul>
          </section>

          <!-- RELATIONER -->
          <section class="article-relations">
            <h3>Relationer</h3>

            <div
              v-for="{ topic } in article.topics"
              :key="topic.id"
            >
              <strong>{{ topic.title }}</strong>

              <p v-if="topic.parentRelations.length">
                Overemner:
                {{
                  topic.parentRelations
                    .map(({ parent }) => parent.title)
                    .join(', ')
                }}
              </p>

              <p v-if="topic.lifeStages.length">
                Direkte tilknyttede livsfaser:
                {{
                  topic.lifeStages
                    .map(({ lifeStage }) => lifeStage.title)
                    .join(', ')
                }}
              </p>
            </div>
          </section>
        </article>
      </template>

      <!-- VALGT GRUPPE ELLER SØGERESULTATER -->
      <template v-else-if="query || selectedGroup">
        <div class="article-section-header">
          <button
            type="button"
            class="articles-back-link"
            @click="backToOverview"
          >
            ← Alle grupper
          </button>

          <span class="article-section-divider"></span>

          <h2>
            {{ query ? 'Søgeresultater' : selectedGroup.title }}
          </h2>

          <small>
            {{ visibleArticles.length }} artikler
          </small>
        </div>

        <div
          v-if="visibleArticles.length"
          class="article-list"
        >
          <button
            v-for="item in visibleArticles"
            :key="item.id"
            type="button"
            class="article-row"
            @click="openArticle(item.id)"
          >
            <div class="article-row-info">
              <small
                v-if="item.groupTitle || item.path.length > 1"
                class="article-breadcrumb"
              >
                {{ item.groupTitle }}

                {{
                  item.groupTitle && item.path.length > 1
                    ? ' / '
                    : ''
                }}

                {{ item.path.slice(0, -1).join(' / ') }}
              </small>

              <strong>{{ item.topicTitle }}</strong>

              <small v-if="item.title !== item.topicTitle">
                {{ item.title }}
              </small>
            </div>

            <span class="article-status">
              {{ item.published ? 'Publiceret' : 'Kladde' }}
              →
            </span>
          </button>
        </div>

        <p v-else>Ingen artikler fundet.</p>
      </template>

      <!-- ALLE GRUPPER -->
      <template v-else>
        <section class="article-group-section">
          <h2>Livsfaser</h2>

          <div class="article-group-grid">
            <button
              v-for="group in lifeStageGroups"
              :key="group.id"
              type="button"
              class="article-group"
              @click="selectGroup(group)"
            >
              <img
                v-if="lifeStageIcons[group.slug]"
                :src="lifeStageIcons[group.slug]"
                alt=""
              />

              <span class="article-group-info">
                <strong>{{ group.title }}</strong>
                <small>{{ group.articles.length }} artikler</small>
              </span>

              <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>

        <section class="article-group-section">
          <h2>Emner</h2>

          <div class="article-group-grid">
            <button
              v-for="group in categoryGroups"
              :key="group.id"
              type="button"
              class="article-group"
              @click="selectGroup(group)"
            >
              <img
                v-if="categoryIcons[group.slug]"
                :src="categoryIcons[group.slug]"
                alt=""
              />

              <span class="article-group-info">
                <strong>{{ group.title }}</strong>
                <small>{{ group.articles.length }} artikler</small>
              </span>

              <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>

        <section
          v-if="otherGroups.length"
          class="article-group-section"
        >
          <h2>Andre</h2>

          <button
            v-for="group in otherGroups"
            :key="group.id"
            type="button"
            class="article-group"
            @click="selectGroup(group)"
          >
            {{ group.title }} ({{ group.articles.length }}) →
          </button>
        </section>
      </template>
    </template>
  </section>
</template>

