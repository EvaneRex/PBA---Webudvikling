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
  <<Sidebar
    @open-login="openLogin"
    @open-register="openRegister"
    @open-search="showSearch = true"
  />
  <main>
    <div 
      v-if="showLogin || showRegister" 
      class="modal-overlay" 
      @click="closeModals"
    ></div>

    <Login 
      v-if="showLogin" 
      @close="closeModals" 
      @open-register="openRegister" 
    />

    <OpretProfil 
      v-if="showRegister" 
      @user-created="handleUserCreated"
    />

    <Modal
      v-if="showSearch"
      :topics="topics"
      @close="showSearch = false"
    />
  </main>
</template>
