<script setup>
import closeIcon from '@/assets/close.svg'
import { API_BASE_URL } from '@/api.js'
import { useModal } from '@/composables/useModal'

const emit = defineEmits(['close'])
const { modal, closeModal, handleBackdropClick } = useModal()
</script>

<template>
  <dialog ref="modal" class="modal opdater" @click="handleBackdropClick" @close="emit('close')">
    <button class="modalClose" type="button" aria-label="Luk" @click="closeModal">
      <img :src="closeIcon" alt="" />
    </button>

    <h2>Tilføj adminbruger</h2>
    <form action="post">
      <label> </label>
    </form>
  </dialog>
</template>
