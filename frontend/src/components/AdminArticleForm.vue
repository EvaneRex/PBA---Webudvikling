<script setup>
import { ref } from 'vue'
import { API_BASE_URL } from '@/api.js'
import ArticleBody from './ArticleBody.vue'

const props = defineProps({
  article: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['saved', 'cancel'])

let nextSourceKey = 0

const form = ref({
  title: props.article.title,
  description: props.article.description || '',
  body: props.article.body,
  published: props.article.published,
  sources: props.article.sources.map((source) => ({
    key: nextSourceKey++,
    title: source.title,
    url: source.url,
  })),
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

  saving.value = true
  errorMessage.value = ''

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/admin/articles/${encodeURIComponent(props.article.id)}`,
      {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: form.value.title,
          description: form.value.description,
          body: form.value.body,
          published: form.value.published,
          expectedUpdatedAt: props.article.updatedAt,
          sources: form.value.sources.map(({ title, url }) => ({ title, url })),
        }),
      },
    )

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
        <h2>Redigér artikel</h2>
        <p>Ændringerne gælder alle steder, hvor artiklen vises.</p>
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

      <label>
        Beskrivelse
        <textarea v-model="form.description" rows="3" maxlength="2000" />
      </label>

      <div class="article-editor-grid">
        <label>
          Artikelindhold
          <textarea v-model="form.body" class="article-editor" rows="18" required />
          <small>Brug # til overskrifter og • til punktopstillinger.</small>
        </label>

        <div class="article-editor-preview">
          <h3>Forhåndsvisning</h3>
          <div class="article-editor-preview-body">
            <h2>{{ form.title }}</h2>
            <ArticleBody :body="form.body" />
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
        <button type="submit" :disabled="saving">{{ saving ? 'Gemmer...' : 'Gem ændringer' }}</button>
      </div>
    </fieldset>
  </form>
</template>

