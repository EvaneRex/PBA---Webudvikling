<script setup>
import { ref, computed, onMounted } from 'vue'

import magnifyingGlassIcon from '../assets/magnifying-glass.svg'

// Emnerne skal senere komme fra backend
const props = defineProps({
  topics: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits([
  'close',
  'select-topic',
])

const modal = ref(null)
const searchInput = ref(null)
const searchQuery = ref('')

// Filtrer emner efter brugerens søgning
const filteredTopics = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  if (!query) {
    return props.topics
  }

  return props.topics.filter((topic) =>
    topic.title.toLowerCase().includes(query)
  )
})

// Åbn modalen, når komponenten vises
onMounted(() => {
  modal.value?.showModal()
  searchInput.value?.focus()
})

function closeModal() {
  modal.value?.close()
}

function selectTopic(topic) {
  emit('select-topic', topic)
  closeModal()
}
</script>

<template>
  <dialog
    ref="modal"
    class="search-modal"
    aria-labelledby="search-modal-title"
    @close="emit('close')"
  >

    <!-- HEADER -->
    <div class="search-modal__header">

      <div>
        <span class="search-modal__eyebrow">
          Find information
        </span>

        <h2 id="search-modal-title">
          Hvad søger du efter?
        </h2>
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
    <form
      class="search-modal__form"
      role="search"
      @submit.prevent
    >

      <label for="search-input">
        Søg efter information
      </label>

      <div class="search-modal__input-wrapper">

        <img
          :src="magnifyingGlassIcon"
          alt=""
        />

        <input
          id="search-input"
          ref="searchInput"
          v-model="searchQuery"
          type="search"
          placeholder="Søg efter information..."
          autocomplete="off"
        />

      </div>

    </form>

    <!-- EMNER -->
    <section class="search-modal__topics">

      <h3>Emner</h3>

      <!-- DYNAMISKE EMNER -->
      <ul
        v-if="filteredTopics.length > 0"
        class="search-modal__topic-list"
      >

        <li
          v-for="topic in filteredTopics"
          :key="topic.id"
        >

          <button
            type="button"
            class="search-modal__topic"
            @click="selectTopic(topic)"
          >
            <span>{{ topic.title }}</span>

            <span
              class="search-modal__arrow"
              aria-hidden="true"
            >
              &rarr;
            </span>
          </button>

        </li>

      </ul>

      <!-- INGEN EMNER INDLÆST -->
      <p
        v-else-if="props.topics.length === 0"
        class="search-modal__empty"
      >
        Emnerne vises her, når de er hentet fra databasen.
      </p>

      <!-- INGEN RESULTATER -->
      <p
        v-else
        class="search-modal__empty"
      >
        Ingen emner matcher din søgning.
      </p>

    </section>

  </dialog>
</template>