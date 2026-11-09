<script setup>
import { ref } from 'vue'

import barsIcon from '../assets/bars.svg'
import bookmarkIcon from '../assets/bookmark.svg'
import magnifyingGlassIcon from '../assets/magnifying-glass.svg'
import logo from '../assets/logo.png'

// Opdateres senere, når backend er klar.
// Data modtages fra App.vue.
const props = defineProps({
  isLoggedIn: {
    type: Boolean,
    default: false,
  },

  bookmarks: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits([
  'open-register',
  'open-login',
  'show-page',
  'open-search',
  'logout',
])

const menuOpen = ref(false)
const openBookmark = ref(null)

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

function closeMenu() {
  menuOpen.value = false
}

function toggleBookmark(id) {
  openBookmark.value = openBookmark.value === id ? null : id
}

function showPage(page) {
  emit('show-page', page)
  closeMenu()
}

function openSearch() {
  emit('open-search')
  closeMenu()
}
</script>

<template>
  <aside class="sidebar">
    <!-- HEADER -->
    <div class="logo-nav">
      <div class="topAside">
        <!-- LOGO -->
        <div class="logo">
          <img :src="logo" alt="Sidens logo" class="logo-image" />
        </div>

        <div class="logo-text">
          <span class="asHeading"> Side navn </span>

          <!-- PROFILNAVIGATION -->
          <div class="nav">
            <template v-if="props.isLoggedIn">
              <button type="button" @click="showPage('profil')">Min profil</button>

              <span>/</span>

              <button type="button" @click="showPage('dashboard')">Dashboard</button>
            </template>

            <button v-else type="button" @click="emit('open-register')">Opret profil</button>
          </div>
        </div>
      </div>

      <!-- MOBIL: LOGGET IND -->
      <button
        class="hamburger"
        type="button"
        :aria-expanded="menuOpen"
        :aria-label="menuOpen ? 'Luk menu' : 'Åbn menu'"
        aria-controls="sidebar-menu"
        @click="toggleMenu"
      >
        <img :src="barsIcon" alt="" />
      </button>
    </div>

    <!-- MENU -->
    <div
      id="sidebar-menu"
      class="hiddenOnMobile"
      :class="{
        'hiddenOnMobile--open': menuOpen,
      }"
    >
      <div class="menu-content">
        <!-- SØGNING -->
        <!-- SØGNING -->
        <button
          type="button"
          class="search-link"
          @click="openSearch"
        >
          <img
            :src="magnifyingGlassIcon"
            alt=""
            class="search-icon"
          />

          <span>Søg efter information</span>
        </button>

        <!-- DIVIDER -->
        <div class="sidebar-divider"></div>

        <!-- BOGMÆRKER -->
        <section 
          class="bookmarks"
          :class="{
            'bookmarks-guest': !props.isLoggedIn,
          }">
          <div
            class="bookmarks-heading"
            :class="{
              'bookmarks-disabled': !props.isLoggedIn,
            }"
          >
            <img :src="bookmarkIcon" alt="" class="bookmark-icon" />

            <span class="asHeading"> Bogmærker </span>
          </div>

          <!-- KUN LOGGET IND -->
          <div v-if="props.isLoggedIn" class="bookmarks-list">
            <!-- INGEN BOGMÆRKER -->
            <p v-if="props.bookmarks.length === 0" class="bookmarks-empty">
              Du har endnu ingen bogmærker.
            </p>

            <!-- DYNAMISKE BOGMÆRKER -->
            <div v-for="bookmark in props.bookmarks" :key="bookmark.id" class="bookmark-item">
              <button
                class="bookmark-button"
                type="button"
                :aria-expanded="openBookmark === bookmark.id"
                @click="toggleBookmark(bookmark.id)"
              >
                <!-- EMNEIKON -->
                <img :src="bookmark.iconUrl || bookmarkIcon" alt="" class="topic-icon" />

                <!-- EMNENAVN -->
                <span class="bookmark-title">
                  {{ bookmark.title }}
                </span>

                <!-- DROPDOWN PIL -->
                <span
                  class="bookmark-chevron"
                  :class="{
                    'bookmark-chevron--open': openBookmark === bookmark.id,
                  }"
                  aria-hidden="true"
                ></span>
              </button>

              <!-- GEMTE ARTIKLER -->
              <div v-if="openBookmark === bookmark.id" class="bookmark-dropdown">
                <RouterLink
                  v-for="article in bookmark.articles || []"
                  :key="article.id"
                  :to="`/artikler/${article.slug}`"
                  @click="closeMenu"
                >
                  {{ article.title }}
                </RouterLink>

                <p v-if="!bookmark.articles?.length">Ingen gemte artikler her endnu.</p>
              </div>
            </div>
          </div>
        </section>

        <!-- DIVIDER -->
        <div class="sidebar-divider"></div>

        <div class="menu-footer">

          <!-- LOGGET IND -->
          <button
            v-if="props.isLoggedIn"
            class="logout"
            type="button"
            @click="emit('logout')"
          >
            <!-- USER SKAL OPDAteres så den får fra bruger -->
            <span class="user-avatar">
              S
            </span>

            <span>Log ud</span>

          </button>


          <!-- IKKE LOGGET IND -->
          <button
            v-else
            class="login"
            type="button"
            @click="emit('open-login')"
          >
            Login
          </button>

        </div>


        </div>


        

      </div>

  </aside>
</template>
