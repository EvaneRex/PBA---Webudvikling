<script setup>
import { ref } from 'vue'
import Sidebar from './components/sidebar.vue'
import Login from './components/login.vue'
import OpretProfil from './components/opretProfil.vue'

const emit = defineEmits(['open-register'])
const showLogin = ref(false)
const showRegister = ref(false)
</script>

<template>
  <Sidebar @open-register="showRegister = true" @open-login="showLogin = true" />
  <main>
    <Login
      v-if="showLogin"
      @open-register="
        showLogin = false,
        showRegister = true
      "
    />

    <OpretProfil v-if="showRegister" />
  </main>
</template>
