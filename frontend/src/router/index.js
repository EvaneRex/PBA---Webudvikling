import { createRouter, createWebHistory } from 'vue-router'

import Dashboard from '../components/dashboard.vue'
import Profil from '../components/profil.vue'
import LifeStage from '../components/lifeStage.vue'
import TvingAdganskodeSkift from '../components/tvingAdganskodeSkift.vue'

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
  {
    path: '/livsfase/:slug',
    name: 'lifeStage',
    component: LifeStage,
  },
  {
    path: '/tving-adganskode-skift',
    name: 'tvingAdganskodeSkift',
    component: TvingAdganskodeSkift,
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
