<script setup>
import { ref } from 'vue'
import Sidebar from './components/sidebar.vue'
import Login from './components/login.vue'
import OpretProfil from './components/opretProfil.vue'

const showLogin = ref(false)
const showRegister = ref(false)

function handleUserCreated() {
  showRegister.value = false
  showLogin.value = true
}
</script>

<template>
  <Sidebar @open-register="showRegister = true" @open-login="showLogin = true" />
  <main>
    <Login v-if="showLogin" @open-register="((showLogin = false), (showRegister = true))" />

    <OpretProfil
      v-if="showRegister"
      @user-created="handleUserCreated"
      @close="showRegister = false"
    />
  </main>
</template>
