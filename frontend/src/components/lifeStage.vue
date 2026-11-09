<script setup>
import { useRoute } from 'vue-router'

const route = useRoute()
</script>

<template>
  <section class="dashboard">

    <RouterLink to="/dashboard">
      ← Tilbage til dashboard
    </RouterLink>

    <h1>
      {{ route.params.slug }}
    </h1>

    <p>
      Her vises information om den valgte livsfase.
    </p>

  </section>
</template>