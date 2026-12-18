<script setup>
import { API_BASE_URL } from '@/api.js'
import { onMounted, ref } from 'vue'
import Sidebar from './components/sidebar.vue'
import Login from './components/login.vue'
import OpretProfil from './components/opretProfil.vue'
import Modal from './components/modal.vue'
import { useRouter } from 'vue-router'
import AdminSidebar from './components/admin/adminSidebar.vue'
import TvingAdganskodeSkift from './components/tvingAdganskodeSkift.vue'

const router = useRouter()
const isLoggedIn = ref(false)
const currentUser = ref(null)
const selectedLifeStages = ref([])
const activeTopics = ref([])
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

async function loadActiveTopics() {
  if (!isLoggedIn.value) {
    activeTopics.value = []
    return
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/me/active-topics`, {
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error('Kunne ikke hente aktive emner')
    }

    const result = await response.json()
    activeTopics.value = result.data || []
  } catch (error) {
    activeTopics.value = []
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
    await loadActiveTopics()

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
onMounted(async () => {
  await Promise.all([checkLogin(), loadTopics()])

  if (
    ['ADMIN', 'EDITOR'].includes(currentUser.value?.role) &&
    router.currentRoute.value.name === 'dashboard'
  ) {
    await router.replace('/admin-dashboard')
  }
})

function handleShowPage(page) {
  if (page === 'profil') {
    router.push('/profil')
  }

  if (page === 'dashboard') {
    router.push('/dashboard')
  }

  if (page === 'admin-content') {
    router.push('/admin-dashboard?section=content')
  }

  if (page === 'admin-dashboard') {
    router.push('/admin-dashboard')
  }

  if (page === 'admin-security-logs') {
    router.push('/admin-dashboard/security-logs')
  }
  if (page === 'admin-users') {
    router.push('/admin-dashboard/users')
  }

  if (page === 'admin-oversigt') {
    router.push('/admin-dashboard/admin-oversigt')
  }
  if (page === 'admin-articles') {
    router.push('/admin-dashboard/articles')
  }
  if (page === 'admin-articles-create') {
    router.push({
      path: '/admin-dashboard/articles',
      query: { create: '1' },
    })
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

async function handleLoginSuccess(loginData) {
  showLogin.value = false

  await checkLogin()

  if (loginData?.mustChangePassword) {
    await router.push('/skift-adgangskode')
    return
  }

  if (['ADMIN', 'EDITOR'].includes(loginData?.role)) {
    await router.push('/admin-dashboard')
    return
  }

  await router.push('/dashboard')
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
    activeTopics.value = []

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

async function handleResetReturn() {
  await router.push('/dashboard')
  openLogin()
}

const emit = defineEmits(['password-changed'])
</script>

<template>
  <component
    :is="['ADMIN', 'EDITOR'].includes(currentUser?.role) ? AdminSidebar : Sidebar"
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
        v-bind="
          route.name === 'dashboard'
            ? {
                isLoggedIn,
                selectedLifeStages,
                activeTopics,
                user: currentUser,
                onActiveTopicsChanged: loadActiveTopics,
                onLoginRequired: openLogin,
              }
            : route.name === 'topicPage'
              ? {
                  isLoggedIn,
                  activeTopics,
                  onActiveTopicsChanged: loadActiveTopics,
                  onLoginRequired: openLogin,
                }
              : route.name === 'profil'
                ? {
                    user: currentUser,
                    onLifeStagesUpdated: checkLogin,
                    onProfileUpdated: handleProfileUpdated,
                    onAccountDeleted: handleAccountDeleted,
                  }
                : route.name === 'adminDashboard'
                  ? { user: currentUser }
                  : {}
        "
        @return-to-login="handleResetReturn"
      />
    </RouterView>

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
      :active-topics="activeTopics"
      @active-topics-changed="loadActiveTopics"
      @bookmarks-changed="loadBookmarks"
      @login-required="handleBookmarkLoginRequired"
      @close="((showSearch = false), (selectedBookmark = null), closeModals)"
    />
    <TvingAdganskodeSkift v-if="currentUser?.mustChangePassword" @password-changed="checkLogin" />
  </main>
</template>
