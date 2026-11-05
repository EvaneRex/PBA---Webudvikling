<script setup>
// Skal opdateres når server + db er opsat
import { ref } from 'vue'

import barsIcon from '../assets/bars.svg'
import bookmarkIcon from '../assets/bookmark.svg'
import magnifyingGlassIcon from '../assets/magnifying-glass.svg'

const emit = defineEmits(['open-register', 'open-login', 'show-page'])

const menuOpen = ref(true)
const isLoggedIn = ref(true)

async function logout() {
  await fetch('http://localhost:3000/api/logout', {
    method: 'POST',
    credentials: 'include',
  })

  isLoggedIn.value = false
  menuOpen.value = false
}
</script>

<template>
  <aside>
    <div class="logo-nav">
      <div class="topAside">
        <img src="" alt="logo" class="logo" />
        <div>
          <span class="asHeading">Side navn</span>
          <div class="nav">
            <template v-if="isLoggedIn">
              <button v-if="isLoggedIn" type="button" @click="emit('show-page', 'profil')">
                Min profil
              </button>
              &nbsp;/&nbsp;
              <button v-if="isLoggedIn" type="button" @click="emit('show-page', 'dashboard')">
                Dashboard
              </button>
            </template>

            <button v-if="!isLoggedIn" type="button" @click="emit('open-register')">
              Opret profil
            </button>
          </div>
        </div>
      </div>
      <button
        v-if="isLoggedIn"
        class="hamburger"
        type="button"
        aria-label="Åbn menu"
        @click="menuOpen = !menuOpen"
      >
        <img :src="barsIcon" alt="" />
      </button>
    </div>

    <!--gemmes på mobil i en menu-->
    <div class="hiddenOnMobile" :class="{ 'hiddenOnMobile--open': menuOpen }">
      <div :class="{ 'menu-content--open': menuOpen }" class="menu-content">
        <img :src="magnifyingGlassIcon" alt="" />
        <RouterLink to="/soeg">Søg efter information</RouterLink>

        <hr />

        <div :class="{ 'bookmarks-disabled': !isLoggedIn }">
          <img :src="bookmarkIcon" alt="Bogmærke" />
          <span class="asHeading">Bogmærker</span>
        </div>

        <hr />

        <button v-if="!isLoggedIn" type="button" @click="emit('open-login')">Log ind</button>

        <button v-else class="logout" type="button" @click="logout">Log ud</button>
      </div>
    </div>
  </aside>
</template>
