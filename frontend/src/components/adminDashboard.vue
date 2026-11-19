<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Users from './users.vue'

const route = useRoute()
const router = useRouter()
const showPasswordModal = ref(false)

const showUsers = computed(() => route.query.dialog === 'users')

function closeUsers() {
  router.push('/admin-dashboard')
}
</script>

<template>
  <section class="admin-dashboard">
    <h1>Admin dashboard</h1>

    <section class="admin-security">
      <h2>Min sikkerhed</h2>
      <p>Opdatér din egen adgangskode.</p>

      <button type="button" @click="showPasswordModal = true">Skift adgangskode</button>
    </section>
  </section>

  <Users v-if="showUsers" @close="closeUsers" />
</template>
