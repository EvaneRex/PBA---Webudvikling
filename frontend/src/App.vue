<script setup>
import { ref } from 'vue'
import Sidebar from './components/sidebar.vue'
import Login from './components/login.vue'
import OpretProfil from './components/opretProfil.vue'
import Modal from './components/modal.vue'

const showLogin = ref(false)
const showRegister = ref(false)
const showSearch = ref(false)

// Skal senere udfyldes med data fra backend
const topics = ref([])
</script>

<template>
  <Sidebar @open-register="showRegister = true" @open-login="showLogin = true" @open-search="showSearch = true" />
  <main>
    <Login v-if="showLogin" @open-register="((showLogin = false), (showRegister = true))" />

    <OpretProfil v-if="showRegister" />

    <Modal
      v-if="showSearch"
      :topics="topics"
      @close="showSearch = false"
    />
  </main>
</template>
