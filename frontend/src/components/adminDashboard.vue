<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Users from './users.vue'

import { API_BASE_URL } from '../api.js'

const route = useRoute()
const router = useRouter()
const showPasswordModal = ref(false)

const showUsers = computed(() => route.query.dialog === 'users')
const dashboard = ref({
  userCount: 0,
  unsuccessfulSearches: [],
})

function closeUsers() {
  router.push('/admin-dashboard')
}

async function loadDashboard() {
  const response = await fetch(`${API_BASE_URL}/api/admin/dashboard`, {
    credentials: 'include',
  })

  const data = await response.json()

  if (response.ok) {
    dashboard.value = data.data
  }
}

onMounted(loadDashboard)
</script>

<template>
  <section class="admin-dashboard">
    <h1>Admin dashboard</h1>
    <p>
      Se hvilke søgeord der ikke har resultater, hvor mange brugere der er oprettet samt ændring af
      admin kodeord. Dertil er der sikkerhedsloggen i bunden som kan hjælpe med at identificere
      mistænksom adfærd bland brugere.
    </p>
  </section>

  <section class="admin-info">
    <div class="search-overview">
      <h2>Søgninger uden resultater</h2>
      <button type="button" @click="loadDashboard">Opdatér</button>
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
        <h3>Brugere oprettet</h3>
        <p>{{ dashboard.userCount }}</p>
      </div>
      <div class="admin-security">
        <h3>Min sikkerhed</h3>
        <p>Opdatér din egen adgangskode.</p>

        <button type="button" @click="showPasswordModal = true">Skift adgangskode</button>
      </div>
    </div>
  </section>

  <section class="security-logs"></section>

  <Users v-if="showUsers" @close="closeUsers" />
</template>
