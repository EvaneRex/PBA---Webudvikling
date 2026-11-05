<script setup>
import Sidebar from './components/sidebar.vue'
import opretProfil from './components/opretProfil.vue'

const showRegister = ref(false)
</script>

<template>
  <Sidebar />
  <main>
    <OpretProfil v-if="showRegister" />
  </main>
</template>
