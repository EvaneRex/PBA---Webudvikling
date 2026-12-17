<script setup>
import { ref, onMounted } from 'vue'
import { API_BASE_URL } from '@/api.js'

const sources = ref([])
const loading = ref(true)
const errorMessage = ref('')

async function loadSources() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await fetch(`${API_BASE_URL}/api/sources`)

    if (!response.ok) {
      throw new Error('Kilderne kunne ikke hentes.')
    }

    const result = await response.json()

    sources.value = result.data
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}

function isSafeUrl(url) {
  try {
    const parsedUrl = new URL(url)

    return (
      ['http:', 'https:'].includes(parsedUrl.protocol) &&
      !parsedUrl.username &&
      !parsedUrl.password
    )
  } catch {
    return false
  }
}

onMounted(loadSources)
</script>

<template>
  <section class="source-list">
    <header>
      <h1>Kildeliste</h1>

      <p>
        Her finder du en samlet oversigt over de kilder,
        der anvendes til informationen på Guidely.
      </p>
    </header>

    <hr />

    <p v-if="loading" role="status">
      Henter kilder...
    </p>

    <p v-else-if="errorMessage" role="alert">
      {{ errorMessage }}
    </p>

   <ul v-else-if="sources.length">
        <li v-for="source in sources" :key="source.id">
            <span class="source-title">
            {{ source.title }}
            </span>

            <a
            v-if="isSafeUrl(source.url)"
            :href="source.url"
            target="_blank"
            rel="noopener noreferrer"
            >
            {{ source.url }}
            </a>

            <span v-else>{{ source.url }}</span>
        </li>
    </ul>

    <p v-else>Der er endnu ikke tilføjet nogen kilder.</p>
  </section>
</template>