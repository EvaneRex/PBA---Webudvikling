<script setup>
// Skal opdateres når server + db er opsat
import { ref } from 'vue'
const isLoggedIn = ref(false)
const isNotLoggedin = ref(true)
</script>

<template>
  <aside>
    <div class="logo+nav">
      <img src="" alt="logo" />
      <div>
        <p></p>
        <template v-if="isLoggedIn">
          <RouterLink to="/profil">Min profil</RouterLink>
          <RouterLink to="/dashboard">Dashboard</RouterLink>
        </template>

        <RouterLink v-else to="/opret-profil">Opret profil</RouterLink>
      </div>
      <RouterLink to="/soeg">Søg efter information</RouterLink>
    </div>
    <hr />
    <div>
      <div>
        <img src="" alt="" />
        <span>Bogmærker</span>
      </div>
    </div>

    <hr />
    <div v-if="isNotLoggedin">
      <button type="button">Log in</button>
    </div>
    <div v-if="isLoggedIn" class="logout">
      <button type="button">Log ud</button>
    </div>
  </aside>
</template>
