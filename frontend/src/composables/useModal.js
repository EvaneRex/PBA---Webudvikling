import { ref, onMounted } from 'vue'

// Så koden ikke gentages på tværs af alle modaler
export function useModal() {
  const modal = ref(null)

  onMounted(() => {
    modal.value?.showModal()
  })

  function closeModal() {
    modal.value?.close()
  }

  function handleBackdropClick(event) {
    if (event.target !== modal.value) return

    const rect = modal.value.getBoundingClientRect()

    const clickedOutside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom

    if (clickedOutside) {
      closeModal()
    }
  }

  return {
    modal,
    closeModal,
    handleBackdropClick,
  }
}
