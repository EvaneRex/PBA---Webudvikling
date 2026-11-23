<script setup>
import { API_BASE_URL } from '@/api.js'
import { onMounted, ref } from 'vue'
import Sidebar from './components/sidebar.vue'
import Login from './components/login.vue'
import OpretProfil from './components/opretProfil.vue'
import Modal from './components/modal.vue'
import { useRouter } from 'vue-router'
import AdminSidebar from './components/adminSidebar.vue'
import TvingAdganskodeSkift from './components/tvingAdganskodeSkift.vue'

const router = useRouter()
const isLoggedIn = ref(false)
const currentUser = ref(null)
const selectedLifeStages = ref([])
const showLogin = ref(false)
const showRegister = ref(false)
const showSearch = ref(false)
const topics = ref([])
const categorySlugs = [
  'barsel',
  'oekonomi',
  'bolig',
  'boern',
  'forsikringer',
  'kaeledyr',
  'rejser-udland',
  'transport',
]

async function loadTopics() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/topics`)

    if (!response.ok) {
      throw new Error('Kunne ikke hente kategorier')
    }

    const result = await response.json()

    const topicBySlug = new Map(result.data.map((topic) => [topic.slug, topic]))

    topics.value = categorySlugs.map((slug) => topicBySlug.get(slug)).filter(Boolean)
  } catch (error) {
    console.error('Fejl ved hentning af kategorier:', error)
  }
}
const bookmarks = ref([])
const selectedBookmark = ref(null)

async function loadBookmarks() {
  if (!isLoggedIn.value) {
    bookmarks.value = []
    return
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/bookmarks`, {
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error('Kunne ikke hente bogmærker')
    }

    const result = await response.json()

    bookmarks.value = [...(result.data?.topics || []), ...(result.data?.articles || [])]
  } catch (error) {
    console.error('Fejl ved hentning af bogmærker:', error)
    bookmarks.value = []
  }
}


async function checkLogin() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/me`, {
      credentials: 'include',
    })

    if (!response.ok) {
      currentUser.value = null
      isLoggedIn.value = false
      selectedLifeStages.value = []
      bookmarks.value = []
      return
    }

    const user = await response.json()
    currentUser.value = user
    isLoggedIn.value = true
    selectedLifeStages.value = user.lifeStages || []

    await loadBookmarks()

    if (user.mustChangePassword && router.currentRoute.value.name !== 'changePassword') {
      await router.push('/skift-adgangskode')
    }
  } catch (error) {
    console.error('Kunne ikke kontrollere login:', error)
    isLoggedIn.value = false
    selectedLifeStages.value = []
    bookmarks.value = []
  }
}
onMounted(() => {
  checkLogin()
  loadTopics()
})

function handleShowPage(page) {
  if (page === 'profil') {
    router.push('/profil')
  }

  if (page === 'dashboard') {
    router.push('/dashboard')
  }

  if (page === 'admin-users') {
    router.push('/admin-dashboard?dialog=users')
  }

  if (page === 'admin-content') {
    router.push('/admin-dashboard?section=content')
  }

  if (page === 'admin-dashboard') {
    router.push('/admin-dashboard')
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

function handleOpenBookmark(bookmark) {
  selectedBookmark.value = bookmark
  showSearch.value = true
}

function handleBookmarkLoginRequired() {
  showSearch.value = false
  openLogin()
}

async function handleLoginSuccess() {
  showLogin.value = false
  await checkLogin()

  if (currentUser.value?.mustChangePassword) {
    return
  }

  if (currentUser.value?.role === 'ADMIN') {
    await router.push('/admin-dashboard')
  }
}

async function handleLogout() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/logout`, {
      method: 'POST',
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error('Kunne ikke logge ud')
    }
    currentUser.value = null
    isLoggedIn.value = false
    bookmarks.value = []
    selectedLifeStages.value = []

    router.push('/dashboard')
  } catch (error) {
    console.error('Logout-fejl:', error)
  }
}

function closeModals() {
  showLogin.value = false
  showRegister.value = false
}

async function handleProfileUpdated() {
  await checkLogin()
}

function handleAccountDeleted() {
  isLoggedIn.value = false
  currentUser.value = null
  bookmarks.value = []
  selectedLifeStages.value = []

  window.alert('Din konto er blevet slettet.')
  router.push('/dashboard')
}

const emit = defineEmits(['password-changed'])
</script>

<template>
  <component
    :is="currentUser?.role === 'ADMIN' ? AdminSidebar : Sidebar"
    :isLoggedIn="isLoggedIn"
    :user="currentUser"
    :bookmarks="bookmarks"
    @open-login="openLogin"
    @open-register="openRegister"
    @open-search="showSearch = true"
    @open-bookmark="handleOpenBookmark"
    @show-page="handleShowPage"
    @logout="handleLogout"
  />
  <main>
    <RouterView v-slot="{ Component, route }">
      <!--Opdatere dashboardet, når der laves ændringer inde på profil siden-->
      <component
        :is="Component"
        @life-stages-updated="checkLogin"
        @profile-updated="handleProfileUpdated"
        @account-deleted="handleAccountDeleted"
        v-bind="
          route.name === 'dashboard'
            ? {
                isLoggedIn,
                selectedLifeStages,
                user: currentUser,
              }
            : route.name === 'profil'
              ? {
                  user: currentUser,
                }
              : {}
        "
      />
    </RouterView>
    <div v-if="showLogin || showRegister" class="modal-overlay" @click="closeModals"></div>

    <Login
      v-if="showLogin"
      @close="closeModals"
      @open-register="openRegister"
      @login-success="handleLoginSuccess"
    />

    <OpretProfil v-if="showRegister" @close="closeModals" @user-created="handleUserCreated" />

    <Modal 
      v-if="showSearch" 
      :topics="topics" 
      :is-logged-in="isLoggedIn"
      :bookmarks="bookmarks"
      :initial-bookmark="selectedBookmark"
      @bookmarks-changed="loadBookmarks"
      @login-required="handleBookmarkLoginRequired"
      @close="
        showSearch = false;
        selectedBookmark = null" />
    <TvingAdganskodeSkift v-if="currentUser?.mustChangePassword" @password-changed="checkLogin" />
  </main>
</template>
