
<script setup>
import { computed } from 'vue'

const props = defineProps({
  body: {
    type: String,
    default: '',
  },
  bodyFormat: {
    type: String,
    default: 'LEGACY',
  },
})

const isManual = computed(() => props.bodyFormat === 'MANUAL')

const blocks = computed(() => {
  const normalizedText = props.body.replace(/\r\n?/g, '\n')

const text = isManual.value
  ? normalizedText.replace(
      /(^|\n)[ \t]*(?:[-–][ \t]+|[•●][ \t]*)/g,
      '$1• ',
    )
  : normalizedText
      .replace(/[ \t]*[•●][ \t]*/g, '\n• ')
      .replace(/(^|\n)[ \t]*[-–][ \t]+/g, '$1• ')

  const result = []
  let paragraph = []
  let list = []

  function flushParagraph() {
    if (paragraph.length) {
      result.push({
        type: 'paragraph',
        text: isManual.value
        ? paragraph.join('\n').trim()
        : paragraph.join(' ').replace(/\s+/g, ' ').trim(),
      })
      paragraph = []
    }
  }

  function flushList() {
    if (list.length) {
      result.push({
        type: 'list',
        items: [...list],
      })
      list = []
    }
  }

  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()

   if (!line) {
        const lastLine = paragraph.at(-1) || ''

        if (isManual.value ||
          /[.!?:]$/.test(lastLine.trim())) {
            flushParagraph()
        }

        flushList()
        continue
    }

   const isHeading =
    /^#{1,6}(?!#)[ \t]*\S/.test(line) ||
    (
        line.length <= 90 &&
        line.endsWith('?')
    )

    if (isHeading) {
    flushParagraph()
    flushList()

    result.push({
        type: 'heading',
        text: line.replace(/^#{1,6}[ \t]*/, ''),
    })
    } else if (line.startsWith('• ')) {
    flushParagraph()
    list.push(line.slice(2).trim())
    } else {
    flushList()
    paragraph.push(line)
    }
  }

  flushParagraph()
  flushList()

  return result
})
</script>

<template>
  <div class="article-body-format" :class="{ 'article-body-format--manual': isManual }">
    <template v-for="(block, index) in blocks" :key="index">
      <h4 v-if="block.type === 'heading'">
        {{ block.text }}
        </h4>

        <p v-else-if="block.type === 'paragraph'">
        {{ block.text }}
        </p>

        <ul v-else>
        <li v-for="(item, itemIndex) in block.items" :key="itemIndex">
          {{ item }}
        </li>
      </ul>
    </template>
  </div>
</template>
