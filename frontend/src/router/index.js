import { createRouter, createWebHistory } from 'vue-router'
import { API_BASE_URL } from '../api.js'
import Dashboard from '../components/dashboard.vue'
import Profil from '../components/profil.vue'
import LifeStage from '../components/lifeStage.vue'
import TvingAdganskodeSkift from '../components/tvingAdganskodeSkift.vue'
import AdminDashboard from '../components/admin/adminDashboard.vue'
import TopicPage from '../components/topicPage.vue'
import ResetPassword from '../components/resetPassword.vue'
import Users from '../components/admin/users.vue'
import SecurityLog from '@/components/admin/securityLog.vue'
import AdminArticles from '@/components/admin/AdminArticles.vue'
import AdminOversigt from '../components/admin/adminOversigt.vue'
import Kildeliste from '../components/Kildeliste.vue'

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
    path: '/emne/:slug',
    name: 'topicPage',
    component: TopicPage,
  },
  {
    path: '/om-os',
    name: 'aboutUs',
    component: () => import('@/components/AboutUs.vue'),
  },
  {
    path: '/kildeliste',
    name: 'sources',
    component: Kildeliste,
  },
  {
    path: '/admin-dashboard',
    name: 'adminDashboard',
    component: AdminDashboard,
    meta: { allowedRoles: ['ADMIN', 'EDITOR'] },
  },
  {
    path: '/skift-adgangskode',
    name: 'changePassword',
    component: TvingAdganskodeSkift,
  },
  {
    path: '/nulstil-adgangskode',
    name: 'resetPassword',
    component: ResetPassword,
  },
  {
    path: '/admin-dashboard/users',
    name: 'adminUsers',
    component: Users,
    meta: { requiresAdmin: true },
  },
  {
    path: '/admin-dashboard/security-logs',
    name: 'adminSecurityLogs',
    component: SecurityLog,
    meta: { requiresAdmin: true },
  },
  {
    path: '/admin-dashboard/articles',
    name: 'adminArticles',
    component: AdminArticles,
    meta: { allowedRoles: ['ADMIN', 'EDITOR'] },
  },
  {
    path: '/admin-dashboard/admin-oversigt',
    name: 'adminOversigt',
    component: AdminOversigt,
    meta: { requiresAdmin: true },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// Beskytter admin dashboard fra frontend, der er beskyttelse i backend også
router.beforeEach(async (to) => {
  const allowedRoles = to.meta.allowedRoles ?? (to.meta.requiresAdmin ? ['ADMIN'] : null)

  if (!allowedRoles) {
    return true
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/me`, {
      credentials: 'include',
    })

    if (!response.ok) {
      return { path: '/dashboard' }
    }

    const user = await response.json()

    if (!allowedRoles.includes(user.role)) {
      return { path: '/dashboard' }
    }

    return true
  } catch (error) {
    console.error('Kunne ikke kontrollere admin-adgang:', error)
    return { path: '/dashboard' }
  }
})

export default router
