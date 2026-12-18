<script setup>
import { ref, computed, watch } from 'vue'
import ExpandTransition from './ExpandTransition.vue';
import ArticleBody from './ArticleBody.vue'

const props = defineProps({
  topic: {
    type: Object,
    required: true,
  },

  level: {
    type: Number,
    default: 0,
  },
  open: {
    type: Boolean,
    default: undefined,
  },
  scrollOnSwitch: {
  type: Boolean,
  default: false,
},
})

const emit = defineEmits(['toggle'])

const localIsOpen = ref(false)
const openChildId = ref(null)
const accordionButton = ref(null)

const isOpen = computed(() => {
  return props.open ?? localIsOpen.value
})

function toggleTopic() {
  const shouldScroll = !isOpen.value && props.scrollOnSwitch

  if (props.open === undefined) {
    localIsOpen.value = !localIsOpen.value
  } else {
    emit('toggle', props.topic.id)
  }
  clearTimeout(scrollTimeout)

  if (shouldScroll) {
    scrollTimeout = setTimeout(() => {
      if (isOpen.value) {
        accordionButton.value?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'nearest',
        })
      }
    }, 350)
  }
}


function toggleChild(childId) {
  openChildId.value =
    openChildId.value === childId ? null : childId
}

watch(isOpen, (open, oldValue, onCleanup) => {
  if (!open) {
    openChildId.value = null
  return
  }

  if (props.level === 0) return

  const timeout = setTimeout(() => {
    accordionButton.value?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
      inline: 'nearest',
    })
  }, 320)

  onCleanup(() => clearTimeout(timeout))
})


</script>

<template>
  <section
    class="topic-accordion"
    :class="{ 'topic-accordion--nested': level > 0 }"
  >
    <button
      ref="accordionButton"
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
            <ArticleBody :body="content.body"/>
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
            :open="openChildId === child.id"
            :scroll-on-switch="openChildId !== null && openChildId !== child.id"
            @toggle="toggleChild"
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