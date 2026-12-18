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

const roleLabels = {
  ADMIN: 'Administrator',
  EDITOR: 'Editor',
}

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
          <RouterLink to="/admin-dashboard" aria-label="Til admin-dashboard">
            <span class="asHeading">Guidely</span>
          </RouterLink>

          <div class="nav">
            <button type="button" @click="showPage('admin-dashboard')">Dashboard</button>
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
          <template v-if="props.user?.role === 'ADMIN'">
            <button type="button" class="search-link" @click="showPage('admin-users')">
              Brugeroversigt
            </button>
            <button type="button" class="search-link" @click="showPage('admin-oversigt')">
              Admin oversigt
            </button>
            <button type="button" class="search-link" @click="showPage('admin-security-logs')">
              Sikkerhedslog
            </button>
          </template>

          <!--Måske skriv et bedre navn? ved ikke om artikler det er beskrivende nok. HUSK at indsætte linki showPAge-->
          <button
            v-if="['ADMIN', 'EDITOR'].includes(props.user?.role)"
            type="button"
            class="search-link"
            @click="showPage('admin-articles')"
          >
            Artikel administation
          </button>

          <button
            v-if="['ADMIN', 'EDITOR'].includes(props.user?.role)"
            type="button"
            class="search-link"
            @click="showPage('admin-articles-create')"
          >
            Opret artikel
          </button>
        </nav>

        <div class="menu-footer-admin">
          <div class="sidebar-divider"></div>
          <div v-if="props.isLoggedIn && props.user" class="admin-account-row">
            <div class="admin-account-info">
              <span class="user-avatar">{{ userInitial }}</span>
              <span>{{ roleLabels[props.user.role] || props.user.role }}</span>
            </div>

            <button class="admin-logout" type="button" @click="emit('logout')">Log ud</button>
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>
