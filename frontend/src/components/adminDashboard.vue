<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Users from './users.vue'
import SecurityLogs from './securityLog.vue'
import refreshIcon from '../assets/refresh.svg'
import usersIcon from '../assets/users.svg'
import { API_BASE_URL } from '../api.js'
import SkiftAdgangskodeAdmin from './skiftAdgangskodeAdmin.vue'

const route = useRoute()
const router = useRouter()
const showPasswordModal = ref(false)
const isRefreshing = ref(false)
const showUsers = computed(() => route.query.dialog === 'users')
const dashboard = ref({
  userCount: 0,
  unsuccessfulSearches: [],
})
const showSecurityLogs = computed(() => route.query.dialog === 'security-logs')

function closeSecurityLogs() {
  router.push('/admin-dashboard')
}

function closeUsers() {
  router.push('/admin-dashboard')
}

async function loadDashboard() {
  isRefreshing.value = true

  try {
    const response = await fetch(`${API_BASE_URL}/api/admin/dashboard`, {
      credentials: 'include',
    })

    const data = await response.json()

    if (response.ok) {
      dashboard.value = data.data
    }
  } finally {
    isRefreshing.value = false
  }
}

onMounted(loadDashboard)
</script>

<template>
  <section class="admin-dashboard">
    <h1>Admin dashboard</h1>
    <p>
      Se hvilke søgeord der ikke har resultater, dette er emner der kan undersøges og tilføjes til
      siden. Derudover er der en oversigt over antallet af brugere der har oprettet sig. I sidebaren
      finder du en bruger oversigt samt en sikkerhedslog.
    </p>
    <hr />
  </section>

  <section class="admin-info">
    <div class="search-overview">
      <div class="search-top">
        <h2>Søgninger uden resultater</h2>
        <button
          type="button"
          class="refresh-button"
          :class="{ 'refresh-button--loading': isRefreshing }"
          :disabled="isRefreshing"
          aria-label="Opdatér dashboard"
          @click="loadDashboard"
        >
          <img :src="refreshIcon" alt="" />
        </button>
      </div>
      <table>
        <thead>
          <tr>
            <th>Søgeord</th>
            <th>Antal søgninger</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="search in dashboard.unsuccessfulSearches" :key="search.query">
            <td>{{ search.query }}</td>
            <td>{{ search.count }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="ekstra-info">
      <div class="users-added">
        <img :src="usersIcon" alt="" class="users-icon" />
        <span>Brugere oprettet:</span>
        <span>{{ dashboard.userCount }}</span>
      </div>
      <div class="admin-security">
        <h3>Min sikkerhed</h3>
        <p>Opdatér din egen adgangskode.</p>

        <button type="button" @click="showPasswordModal = true">Skift adgangskode</button>
      </div>
    </div>
  </section>

  <Users v-if="showUsers" @close="closeUsers" />
  <SecurityLogs v-if="showSecurityLogs" @close="closeSecurityLogs" />
  <SkiftAdgangskodeAdmin v-if="showPasswordModal" @close="showPasswordModal = false" />
</template>
