<script setup>
import { ref } from 'vue'

const showPasswordModal = ref(false)
</script>

<template>
  <section class="admin-dashboard">
    <h1>Admin dashboard</h1>

    <section class="admin-security">
      <h2>Min sikkerhed</h2>
      <p>Opdatér din egen adgangskode.</p>

      <button type="button" @click="showPasswordModal = true">Skift adgangskode</button>
    </section>
  </section>
</template>
