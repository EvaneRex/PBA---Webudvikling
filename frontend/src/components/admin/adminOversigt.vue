<script setup>
import { ref } from 'vue'
import AddAdminModal from './addAdminModal.vue'

const showAddAdminModal = ref(false)
</script>
<template>
  <section>
    <h1>Admin oversigt</h1>

    <section>
      <h2>Tilføj adminbruger</h2>
      <p>
        Her kan du tilføje en adminbruger og tildele dem en rolle baseret på hvad de skal have
        adgang til.
      </p>
      <button type="button" @click="showAddAdminModal = true">Tilføj adminbruger</button>
    </section>

    <section>
      <h2>Adminliste</h2>
      <p>Dette er en oversigt over hvem der har admin adgang og deres rolle.</p>
    </section>
    <AddAdminModal v-if="showAddAdminModal" @close="showAddAdminModal = false" />
  </section>
</template>
