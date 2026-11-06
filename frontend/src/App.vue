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
function openLogin() {
  showRegister.value = false
  showLogin.value = true
}
function openRegister() {
  showLogin.value = false
  showRegister.value = true
}

function closeModals() {
  showLogin.value = false
  showRegister.value = false
}
</script>

<template>
  <Sidebar @open-login="openLogin" @open-register="openRegister" />
  <main>
    <div v-if="showLogin || showRegister" class="modal-overlay" @click="closeModals"></div>
    <Login v-if="showLogin" @close="closeModals" @open-register="openRegister" />

    <OpretProfil v-if="showRegister" @user-created="handleUserCreated" @close="closeModals" />
  </main>
</template>
