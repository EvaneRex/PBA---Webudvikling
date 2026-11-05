<script>
// Skal opdateres når server + db er opsat
import { ref } from 'vue'
const isLoggedIn = ref(false)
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
    </div>
  </aside>
</template>
