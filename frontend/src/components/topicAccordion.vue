<script setup>
import { ref } from 'vue'
import ExpandTransition from './ExpandTransition.vue';


defineProps({
  topic: {
    type: Object,
    required: true,
  },

  level: {
    type: Number,
    default: 0,
  },
})

const isOpen = ref(false)

function toggleTopic() {
  isOpen.value = !isOpen.value
}

function formatArticleBody(body) {
  if (!body) return []

  return body
    .replace(/\s*•\s*/g, '\n• ')
    .replace(/\s+–\s+/g, '\n– ')
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
}

</script>

<template>
  <section
    class="topic-accordion"
    :class="{ 'topic-accordion--nested': level > 0 }"
  >
    <button
      type="button"
      class="topic-accordion__button"
      :aria-expanded="isOpen"
      @click="toggleTopic"
    >
      <span>{{ topic.title }}</span>

      <span
        class="topic-accordion__arrow"
        :class="{ 'topic-accordion__arrow--open': isOpen }"
        aria-hidden="true"
      >
        <img src="../assets/Vector.svg" alt="">
      </span>
    </button>
    <ExpandTransition>
      <div
        v-if="isOpen"
        class="topic-accordion__content"
      >
        <p v-if="topic.description">
          {{ topic.description }}
        </p>

        <article
          v-for="content in topic.contents || []"
          :key="content.id"
          class="topic-accordion__article"
        >
          <h3 v-if="content.title !== topic.title">
            {{ content.title }}
          </h3>

          <div class="topic-accordion__body">
            <p
              v-for="(paragraph, index) in formatArticleBody(content.body)"
              :key="index"
              :class="{
                'topic-accordion__bullet':
                  paragraph.startsWith('•') || paragraph.startsWith('–')
              }"
            >
              {{ paragraph }}
            </p>
          </div>
        </article>

        <div
          v-if="topic.children?.length"
          class="topic-accordion__children"
        >
          <TopicAccordion
            v-for="child in topic.children"
            :key="child.id"
            :topic="child"
            :level="level + 1"
          />
        </div>

        <p
          v-if="
            !topic.description &&
            !topic.contents?.length &&
            !topic.children?.length
          "
          class="topic-accordion__empty"
        >
          Der er endnu ikke tilføjet information til dette emne.
        </p>
      </div>
    </ExpandTransition>
  </section>
</template>