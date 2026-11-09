<script setup>
import { onMounted, ref } from 'vue'
import Sidebar from './components/sidebar.vue'
import Login from './components/login.vue'
import OpretProfil from './components/opretProfil.vue'
import Modal from './components/modal.vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const isLoggedIn = ref(false)

const showLogin = ref(false)
const showRegister = ref(false)
const showSearch = ref(false)

// Skal senere udfyldes med data fra backend
const topics = ref([])
const bookmarks = ref([])

async function checkLogin() {
  try {
    const response = await fetch('http://localhost:3000/api/me', {
      credentials: 'include',
    })

    isLoggedIn.value = response.ok

  } catch (error) {
    console.error('Kunne ikke kontrollere login:', error)
    isLoggedIn.value = false
  }
}
onMounted(() => {
  checkLogin()
})



function handleShowPage(page) {
  if (page === 'profil') {
    router.push('/profil')
  }

  if (page === 'dashboard') {
    router.push('/dashboard')
  }
}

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

function handleLoginSuccess() {
  isLoggedIn.value = true
  showLogin.value = false
}

async function handleLogout() {
  try {
    const response = await fetch('http://localhost:3000/api/logout', {
      method: 'POST',
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error('Kunne ikke logge ud')
    }

    isLoggedIn.value = false
    bookmarks.value = []

    router.push('/dashboard')

  } catch (error) {
    console.error('Logout-fejl:', error)
  }
}

function closeModals() {
  showLogin.value = false
  showRegister.value = false
}
</script>

<template>
  <Sidebar
    :isLoggedIn="isLoggedIn"
    @open-login="openLogin"
    @open-register="openRegister"
    @open-search="showSearch = true"
    @show-page="handleShowPage"
    @logout="handleLogout"
  />
  <main>
    <router-view />
    <div 
      v-if="showLogin || showRegister" 
      class="modal-overlay" 
      @click="closeModals"
    ></div>

    <Login 
      v-if="showLogin" 
      @close="closeModals" 
      @open-register="openRegister" 
      @login-success="handleLoginSuccess"
    />

    <OpretProfil 
      v-if="showRegister" 
      @close="closeModals"
      @user-created="handleUserCreated"
    />

    <Modal
      v-if="showSearch"
      :topics="topics"
      @close="showSearch = false"
    />
  </main>
</template>
