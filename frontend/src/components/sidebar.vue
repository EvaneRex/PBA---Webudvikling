<script setup>
import { ref, computed } from 'vue'

import barsIcon from '../assets/bars.svg'
import bookmarkIcon from '../assets/bookmark.svg'
import magnifyingGlassIcon from '../assets/magnifying-glass.svg'
import logo from '../assets/logo.svg'
import { categoryIcons } from '@/utils/icons.js'
import ExpandTransition from './ExpandTransition.vue'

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

  user: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['open-register', 'open-login', 'show-page', 'open-search', 'open-bookmark', 'logout'])

const menuOpen = ref(false)
const openBookmark = ref(null)

const userInitial = computed(() => {
  if (!props.isLoggedIn || !props.user?.name) {
    return ''
  }

  return props.user.name.trim().charAt(0).toUpperCase()
})

const groupedBookmarks = computed(() => {
  const groups = new Map()

  for (const bookmark of props.bookmarks) {
    const category = bookmark.category

    const categoryId = category?.id || 'other'

    if (!groups.has(categoryId)) {
      groups.set(categoryId, {
        id: categoryId,
        title: category?.title || 'Andre',
        slug: category?.slug || '',
        iconUrl: categoryIcons[category?.slug] || bookmarkIcon,
        items: [],
      })
    }

    groups.get(categoryId).items.push(bookmark)
  }

  return Array.from(groups.values()).sort((a, b) =>
    a.title.localeCompare(b.title, 'da'),
  )
})

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

function closeMenu() {
  menuOpen.value = false
}

function toggleBookmark(id) {
  openBookmark.value = openBookmark.value === id ? null : id
}

function openSavedBookmark(bookmark) {
  emit('open-bookmark', bookmark)
  closeMenu()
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
        <button type="button" class="search-link" @click="openSearch">
          <img :src="magnifyingGlassIcon" alt="" class="search-icon" />

          <span>Søg efter information</span>
        </button>

        <!-- DIVIDER -->
        <div class="sidebar-divider"></div>

        <!-- BOGMÆRKER -->
        <section
          class="bookmarks"
          :class="{
            'bookmarks-guest': !props.isLoggedIn,
          }"
        >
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
              <p
                v-if="groupedBookmarks.length === 0"
                class="bookmarks-empty"
              >
                Du har endnu ingen bogmærker.
              </p>

              <!-- KATEGORIER MED GEMTE BOGMÆRKER -->
              <div
                v-for="category in groupedBookmarks"
                :key="category.id"
                class="bookmark-item"
              >

                <!-- KATEGORIKNAP -->
                <button
                  type="button"
                  class="bookmark-button"
                  :aria-expanded="openBookmark === category.id"
                  @click="toggleBookmark(category.id)"
                >

                  <!-- KATEGORIENS IKON -->
                  <img
                    :src="category.iconUrl"
                    alt=""
                    class="topic-icon"
                  />

                  <!-- KATEGORIENS NAVN -->
                  <span class="bookmark-title">
                    {{ category.title }}
                  </span>

                  <!-- PIL -->
                  <span
                    class="bookmark-chevron"
                    :class="{
                      'bookmark-chevron--open': openBookmark === category.id,
                    }"
                    aria-hidden="true"
                  ></span>

                </button>

                <!-- GEMTE UNDEREMNER OG ARTIKLER -->
                
                <div
                  v-if="openBookmark === category.id"
                  class="bookmark-dropdown"
                >

                  <button
                    v-for="item in category.items"
                    :key="`${item.type}-${item.id}`"
                    type="button"
                    class="bookmark-entry"
                    @click="openSavedBookmark(item)"
                  >
                    {{ item.title }}
                  </button>

                </div>
                
              </div>

            </div>
          
        </section>

       

        <!-- DIVIDER -->
        <div class="sidebar-divider"></div>

        <div class="menu-footer">
          <!-- LOGGET IND -->
          <button v-if="props.isLoggedIn" class="logout" type="button" @click="emit('logout')">
            <!-- USER SKAL OPDAteres så den får fra bruger -->
            <span class="user-avatar">
              {{ userInitial }}
            </span>

            <span>Log ud</span>
          </button>

          <!-- IKKE LOGGET IND -->
          <button v-else class="login" type="button" @click="emit('open-login')">Login</button>

          <RouterLink
          to="/om-os"
          class="about-us-link"
          @click="closeMenu"
        >
          Om os
        </RouterLink>
        </div>
      </div>
    </div>
  </aside>
</template>
