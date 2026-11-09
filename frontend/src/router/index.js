import { createRouter, createWebHistory } from 'vue-router'

import Dashboard from '../components/dashboard.vue'
import Profil from '../components/profil.vue'

const routes = [
  {
    path: '/',
    redirect: '/dashboard',
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: Dashboard,
  },
  {
    path: '/profil',
    name: 'profil',
    component: Profil,
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router