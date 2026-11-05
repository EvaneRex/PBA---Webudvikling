<script setup>
// Skal opdateres når server + db er opsat
import { ref } from 'vue'

import barsIcon from '../assets/bars.svg'
import bookmarkIcon from '../assets/bookmark.svg'
import magnifyingGlassIcon from '../assets/magnifying-glass.svg'

const menuOpen = ref(true)
const isLoggedIn = ref(true)
</script>

<template>
  <aside>
    <div class="logo-nav">
      <img src="" alt="logo" />
      <p>Side navn</p>
      <div>
        <template v-if="isLoggedIn">
          <RouterLink to="/profil">Min profil</RouterLink>
          <RouterLink to="/dashboard">Dashboard</RouterLink>
        </template>

        <RouterLink v-else to="/opret-profil"> Opret profil </RouterLink>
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

    <div :class="{ 'menu-content--open': menuOpen }" class="menu-content">
      <img :src="magnifyingGlassIcon" alt="" />
      <RouterLink to="/soeg">Søg efter information</RouterLink>

      <hr />

      <div :class="{ 'bookmarks-disabled': !isLoggedIn }">
        <img :src="bookmarkIcon" alt="Bogmærke" />
        <span>Bogmærker</span>
      </div>

      <hr />

      <RouterLink v-if="!isLoggedIn" to="/login"> Log ind </RouterLink>

      <button v-else class="logout" type="button">Log ud</button>
    </div>
  </aside>
</template>
