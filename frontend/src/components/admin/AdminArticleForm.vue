<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { API_BASE_URL } from '@/api.js'
import ArticleBody from '../ArticleBody.vue'

const props = defineProps({
  article: {
    type: Object,
    default: null,
  },
  mode: {
    type: String,
    default: 'edit',
  },
})

const emit = defineEmits(['saved', 'cancel'])

const isCreate = computed(() => props.mode === 'create')

const options = ref({
  categories: [],
  lifeStages: [],
})

const optionsLoading = ref(false)
const optionsError = ref('')

let nextSourceKey = 0

const form = ref({
  title: props.article?.title || '',
  description: props.article?.description || '',
  body: props.article?.body || '',
  published: props.article?.published ?? false,

  categoryId: '',
  subtopicId: '',
  lifeStageIds: [],

  sources: (props.article?.sources || []).map((source) => ({
    key: nextSourceKey++,
    title: source.title,
    url: source.url,
  })),
})

const hasPlacement = computed(() =>
  Boolean(form.value.categoryId) ||
  form.value.lifeStageIds.length > 0
)

const availableSubtopics = computed(() =>
  options.value.categories.find(
    (category) => category.id === form.value.categoryId,
  )?.subtopics || [],
)

// Nulstil underemnet, når kategorien ændres
watch(
  () => form.value.categoryId,
  () => {
    form.value.subtopicId = ''
  },
)

// Henter valgmuligheder til oprettelse
async function loadOptions() {
  optionsLoading.value = true
  optionsError.value = ''

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/admin/article-options`,
      {
        credentials: 'include',
      },
    )

    if (!response.ok) {
      throw new Error('Kategorier og livsfaser kunne ikke hentes.')
    }

    const result = await response.json()

    options.value = result.data
  } catch (error) {
    optionsError.value = error.message
  } finally {
    optionsLoading.value = false
  }
}

// Hentes kun ved oprettelse af en artikel
onMounted(() => {
  if (isCreate.value) {
    loadOptions()
  }
})

const saving = ref(false)
const errorMessage = ref('')

function addSource() {
  form.value.sources.push({
    key: nextSourceKey++,
    title: '',
    url: '',
  })
}

function removeSource(index) {
  form.value.sources.splice(index, 1)
}

async function saveArticle() {
  if (saving.value) return

  if (
    isCreate.value &&
    (!hasPlacement.value ||
      optionsError.value ||
      optionsLoading.value)
    ) {
      errorMessage.value = 'Vælg mindst en kategori eller livsfase, før du gemmer artiklen.'
      return
    }
  
  if (!isCreate.value && !props.article?.id) {
    errorMessage.value = 'Artiklen blev ikke fundet.'
    return
  }

  saving.value = true
  errorMessage.value = ''

  try {
    const url = isCreate.value
      ? `${API_BASE_URL}/api/admin/articles`
      : `${API_BASE_URL}/api/admin/articles/${encodeURIComponent(props.article.id)}`

    const response = await fetch(url, {
      method: isCreate.value ? 'POST' : 'PATCH',

      credentials: 'include',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify({
        title: form.value.title,
        description: form.value.description,
        body: form.value.body,
        published: form.value.published,

        sources: form.value.sources.map(({ title, url }) => ({
          title,
          url,
        })),

        ...(isCreate.value
          ? {
              categoryId: form.value.categoryId || null,
              subtopicId: form.value.subtopicId || null,
              lifeStageIds: form.value.lifeStageIds,
            }
          : {
              expectedUpdatedAt: props.article.updatedAt,
            }),
      }),
    })

    const result = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new Error(result.message || 'Artiklen kunne ikke gemmes.')
    }

    emit('saved', result.data.id)
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form class="admin-article-form" @submit.prevent="saveArticle">
    <header>
      <div>
        <h2>{{ isCreate ? 'Opret artikel' : 'Redigér artikel' }}</h2>
        <p v-if="isCreate">
          Vælg mindst en kategori eller livsfaser, som artiklen skal tilhører.
        </p>
        <p v-else>
          Ændringerne gælder alle steder, hvor artiklen vises.</p>
      </div>
      <button type="button" class="secondary" :disabled="saving" @click="emit('cancel')">
        Annuller
      </button>
    </header>

    <fieldset :disabled="saving">
      <label>
        Artiklens titel
        <input v-model="form.title" type="text" maxlength="300" required />
      </label>

      <!-- Placering af ny artikel -->
      <section v-if="isCreate" class="article-placement">
        <h3>Placering</h3>

        <p v-if="optionsLoading" role="status">
          Henter valgmuligheder...
        </p>

        <div v-else-if="optionsError">
          <p role="alert">{{ optionsError }}</p>

          <button
            type="button"
            class="secondary"
            @click="loadOptions"
          >
            Prøv igen
          </button>
        </div>

        <template v-else>

          <!-- Kategori -->
          <label>
            Kategori

            <select v-model="form.categoryId">
              <option disabled value="">
                Vælg en kategori
              </option>

              <option
                v-for="category in options.categories"
                :key="category.id"
                :value="category.id"
              >
                {{ category.title }}
              </option>
            </select>
          </label>

          <!-- Underemne -->
          <label>
            Underemne (valgfrit)

            <select
              v-model="form.subtopicId"
              :disabled="!form.categoryId"
            >
              <option value="">
                Opret som selvstændigt underemne
              </option>

              <option
                v-for="subtopic in availableSubtopics"
                :key="subtopic.id"
                :value="subtopic.id"
              >
                {{ subtopic.label }}
              </option>
            </select>
          </label>

          <!-- Livsfaser -->
          <fieldset class="article-life-stages">
            <legend>Livsfaser</legend>

            <div class="article-life-stage-grid">
              <label
                v-for="stage in options.lifeStages"
                :key="stage.id"
                class="article-life-stage-option"
              >
                <input
                  v-model="form.lifeStageIds"
                  type="checkbox"
                  :value="stage.id"
                />

                {{ stage.title }}
              </label>
            </div>

            <small>
              Du kan vælge flere livsfaser. Hvis du ikke vælger en kategori, skal du vælge mindst en livsfase.
            </small>
          </fieldset>

        </template>
      </section>

      <label>
        Beskrivelse
        <textarea v-model="form.description" rows="3" maxlength="2000" />
      </label>

      <div class="article-editor-grid">
        <label>
          Artikelindhold
          <textarea v-model="form.body" class="article-editor" rows="18" required />
          <small>Brug # til overskrifter og • eller - til punktopstillinger. Sætning skal afsluttes med et punktum, før linjeskift virker.</small>
        </label>

        <div class="article-editor-preview">
          <h3>Forhåndsvisning</h3>
          <div class="article-editor-preview-body">
            <h2>{{ form.title }}</h2>
            <ArticleBody :body="form.body" :body-format="isCreate ? 'MANUAL' : article?.bodyFormat" />
          </div>
        </div>
      </div>

      <section class="article-source-section">
        <header>
          <h3>Kilder</h3>
          <button type="button" class="secondary" :disabled="form.sources.length >= 50" @click="addSource">
            + Tilføj kilde
          </button>
        </header>

        <p v-if="!form.sources.length">Artiklen har ingen tilknyttede kilder.</p>

        <div v-for="(source, index) in form.sources" :key="source.key" class="article-source">
          <label>
            Kildens titel
            <input v-model="source.title" type="text" maxlength="300" required />
          </label>
          <label>
            URL
            <input v-model="source.url" type="url" maxlength="2048" placeholder="https://..." required />
          </label>
          <button type="button" class="secondary remove-source" @click="removeSource(index)">Fjern</button>
        </div>
      </section>

      <label class="publication-status">
        <input v-model="form.published" type="checkbox" />
        Publiceret
      </label>
      <small>Når publiceret er slået fra, vises artiklen ikke som publiceret indhold på brugerfladen.</small>

      <p v-if="errorMessage" class="article-form-error" role="alert">{{ errorMessage }}</p>

      <div class="article-form-actions">
        <button 
          type="submit" 
          :disabled="
            saving ||
            (isCreate &&
              (optionsLoading || optionsError || !hasPlacement)
            )">
            {{ saving 
              ? 'Gemmer...' 
              :isCreate 
                ? 'Opret artikel' 
                : 'Gem ændringer'
            }}
          </button>
      </div>
    </fieldset>
  </form>
</template>

