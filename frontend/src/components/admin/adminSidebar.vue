<script setup>
import { computed, ref } from 'vue'
import barsIcon from '@/assets/bars.svg'
import logo from '@/assets/logo.svg'

const props = defineProps({
  isLoggedIn: {
    type: Boolean,
    default: false,
  },

  user: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['show-page', 'logout'])

const menuOpen = ref(false)

const userInitial = computed(() => {
  if (!props.isLoggedIn || !props.user?.name) {
    return ''
  }

  return props.user.name.trim().charAt(0).toUpperCase()
})

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

function closeMenu() {
  menuOpen.value = false
}

function showPage(page) {
  emit('show-page', page)
  closeMenu()
}
</script>

<template>
  <aside class="sidebar">
    <div class="logo-nav">
      <div class="topAside">
        <RouterLink to="/admin-dashboard" class="logo" aria-label="Til admin-dashboard">
          <img :src="logo" alt="Sidens logo" class="logo-image" />
        </RouterLink>

        <div class="logo-text">
          <span class="asHeading"> Side navn </span>
          <div class="nav">
            <button type="button" @click="showPage('admin-dashboard')">Admin dashboard</button>
            <span></span>
          </div>
        </div>
      </div>

      <button
        class="hamburger"
        type="button"
        :aria-expanded="menuOpen"
        :aria-label="menuOpen ? 'Luk menu' : 'Åbn menu'"
        aria-controls="admin-sidebar-menu"
        @click="toggleMenu"
      >
        <img :src="barsIcon" alt="" />
      </button>
    </div>

    <div
      id="admin-sidebar-menu"
      class="hiddenOnMobile"
      :class="{ 'hiddenOnMobile--open': menuOpen }"
    >
      <div class="menu-content">
        <nav class="admin-nav">
          <button type="button" class="search-link" @click="showPage('admin-users')">
            Brugeroversigt
          </button>
          <button type="button" class="search-link" @click="showPage('admin-oversigt')">
            Adminoversigt
          </button>
          <button type="button" class="search-link" @click="showPage('admin-security-logs')">
            Sikkerhedslog
          </button>
        </nav>

        <div class="menu-footer-admin">
          <div class="sidebar-divider"></div>
          <button v-if="props.isLoggedIn" class="logout" type="button" @click="emit('logout')">
            <span class="user-avatar">
              {{ userInitial }}
            </span>

            <span>Log ud</span>
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>
