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
      <div class="topAside">
        <img src="" alt="logo" class="logo" />
        <div>
          <span class="asHeading">Side navn</span>
          <div class="nav">
            <template v-if="isLoggedIn">
              <RouterLink to="/profil">Min profil</RouterLink>
              &nbsp;/&nbsp;
              <RouterLink to="/dashboard">Dashboard</RouterLink>
            </template>

            <RouterLink v-else to="/opret-profil"> Opret profil </RouterLink>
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
    <div
      class="hiddenOnMobile"
      :class="{ 'hiddenOnMobile--open': menuOpen }"
    >
      <div :class="{ 'menu-content--open': menuOpen }" class="menu-content">
        <img :src="magnifyingGlassIcon" alt="" />
        <RouterLink to="/soeg">Søg efter information</RouterLink>

        <hr />

        <div :class="{ 'bookmarks-disabled': !isLoggedIn }">
          <img :src="bookmarkIcon" alt="Bogmærke" />
          <span class="asHeading">Bogmærker</span>
        </div>

        <hr />

        <RouterLink v-if="!isLoggedIn" to="/login"> Log ind </RouterLink>

        <button v-else class="logout" type="button">Log ud</button>
      </div>
    </div>
  </aside>
</template>

