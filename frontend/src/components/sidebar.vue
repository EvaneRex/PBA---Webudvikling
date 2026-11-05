<script setup>
import { ref } from 'vue'

import barsIcon from '../assets/bars.svg'
import bookmarkIcon from '../assets/bookmark.svg'
import magnifyingGlassIcon from '../assets/magnifying-glass.svg'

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
  openBookmark.value =
    openBookmark.value === id ? null : id
}

function showPage(page) {
  emit('show-page', page)
  closeMenu()
}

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
  <aside class="sidebar">

    <!-- HEADER -->
    <div class="logo-nav">

      <div class="topAside">

        <!-- LOGO -->
        <div class="logo" aria-hidden="true"></div>

        <div class="logo-text">

          <span class="asHeading">
            Side navn
          </span>

          <!-- PROFILNAVIGATION -->
          <div class="nav">

            <template v-if="props.isLoggedIn">

              <button
                type="button"
                @click="showPage('profil')"
              >
                Min profil
              </button>

              <span>/</span>

              <button
                type="button"
                @click="showPage('dashboard')"
              >
                Dashboard
              </button>

            </template>

            <button
              v-else
              type="button"
              @click="emit('open-register')"
            >
              Opret profil
            </button>

          </div>

        </div>

      </div>


      <!-- MOBIL: LOGGET IND -->
      <button
        v-if="props.isLoggedIn"
        class="hamburger"
        type="button"
        :aria-expanded="menuOpen"
        :aria-label="menuOpen ? 'Luk menu' : 'Åbn menu'"
        aria-controls="sidebar-menu"
        @click="toggleMenu"
      >
        <img :src="barsIcon" alt="" />
      </button>


      <!-- MOBIL: IKKE LOGGET IND -->
      <RouterLink
        v-else
        to="/soeg"
        class="mobile-search"
        aria-label="Søg efter information"
      >
        <img
          :src="magnifyingGlassIcon"
          alt=""
        />
      </RouterLink>

    </div>


    <!-- MENU -->
    <div
      id="sidebar-menu"
      class="hiddenOnMobile"
      :class="{
        'hiddenOnMobile--open': props.isLoggedIn && menuOpen
      }"
    >

      <div class="menu-content">

        <!-- SØGNING -->
        <RouterLink
          to="/soeg"
          class="search-link"
          @click="closeMenu"
        >

          <img
            :src="magnifyingGlassIcon"
            alt=""
            class="search-icon"
          />

          <span>
            Søg efter information
          </span>

        </RouterLink>


        <!-- DIVIDER -->
        <div class="sidebar-divider"></div>


        <!-- BOGMÆRKER -->
        <section class="bookmarks">

          <div
            class="bookmarks-heading"
            :class="{
              'bookmarks-disabled': !props.isLoggedIn
            }"
          >

            <img
              :src="bookmarkIcon"
              alt=""
              class="bookmark-icon"
            />

            <span class="asHeading">
              Bogmærker
            </span>

          </div>


          <!-- KUN LOGGET IND -->
          <div
            v-if="props.isLoggedIn"
            class="bookmarks-list"
          >

            <!-- INGEN BOGMÆRKER -->
            <p
              v-if="props.bookmarks.length === 0"
              class="bookmarks-empty"
            >
              Du har endnu ingen bogmærker.
            </p>


            <!-- DYNAMISKE BOGMÆRKER -->
            <div
              v-for="bookmark in props.bookmarks"
              :key="bookmark.id"
              class="bookmark-item"
            >

              <button
                class="bookmark-button"
                type="button"
                :aria-expanded="openBookmark === bookmark.id"
                @click="toggleBookmark(bookmark.id)"
              >

                <!-- EMNEIKON -->
                <img
                  :src="bookmark.iconUrl || bookmarkIcon"
                  alt=""
                  class="topic-icon"
                />

                <!-- EMNENAVN -->
                <span class="bookmark-title">
                  {{ bookmark.title }}
                </span>

                <!-- DROPDOWN PIL -->
                <span
                  class="bookmark-chevron"
                  :class="{
                    'bookmark-chevron--open':
                      openBookmark === bookmark.id
                  }"
                  aria-hidden="true"
                ></span>

              </button>


              <!-- GEMTE ARTIKLER -->
              <div
                v-if="openBookmark === bookmark.id"
                class="bookmark-dropdown"
              >

                <RouterLink
                  v-for="article in bookmark.articles || []"
                  :key="article.id"
                  :to="`/artikler/${article.slug}`"
                  @click="closeMenu"
                >
                  {{ article.title }}
                </RouterLink>

                <p v-if="!bookmark.articles?.length">
                  Ingen gemte artikler her endnu.
                </p>

              </div>

            </div>

          </div>

        </section>


        <!-- FOOTER -->
        <div class="menu-footer">

          <!-- LOGGET IND -->
          <button
            v-if="props.isLoggedIn"
            class="logout"
            type="button"
            @click="emit('logout')"
          >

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

        <hr />

        <button v-if="!isLoggedIn" type="button" @click="emit('open-login')">Log ind</button>

        <button v-else class="logout" type="button">Log ud</button>
      </div>

    </div>

  </aside>
</template>

