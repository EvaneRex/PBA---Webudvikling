<script setup>
import { onMounted, ref } from 'vue'
import { API_BASE_URL } from '@/api.js'
import AddAdminModal from './addAdminModal.vue'

const showAddAdminModal = ref(false)
const admins = ref([])
const errorMessage = ref('')
const isLoading = ref(false)

async function loadAdmins() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await fetch(`${API_BASE_URL}/api/admin/admins`, {
      credentials: 'include',
    })
    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Adminlisten kunne ikke hentes')
    }

    admins.value = result.data
  } catch (error) {
    console.error('Fejl ved hentning af adminlisten:', error)
    errorMessage.value = error instanceof Error ? error.message : 'Adminlisten kunne ikke hentes'
  } finally {
    isLoading.value = false
  }
}

async function forcePasswordChange(admin) {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/admin/users/${admin.id}/force-password-change`,
      { method: 'PATCH', credentials: 'include' },
    )
    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Adgangskodeskift kunne ikke kræves')
    }

    admin.mustChangePassword = true
  } catch (error) {
    console.error('Fejl ved krav om adgangskodeskift:', error)
    errorMessage.value =
      error instanceof Error ? error.message : 'Adgangskodeskift kunne ikke kræves'
  }
}

async function deleteAdmin(admin) {
  if (!window.confirm(`Er du sikker på, at du vil slette kontoen for ${admin.name}?`)) {
    return
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/admin/users/${admin.id}`, {
      method: 'DELETE',
      credentials: 'include',
    })
    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Kontoen kunne ikke slettes')
    }

    admins.value = admins.value.filter((item) => item.id !== admin.id)
  } catch (error) {
    console.error('Fejl ved sletning af admin-konto:', error)
    errorMessage.value = error instanceof Error ? error.message : 'Kontoen kunne ikke slettes'
  }
}

onMounted(loadAdmins)
</script>
<template>
  <section class="admin-oversigt">
    <h1>Admin oversigt</h1>
    <hr />
    <section>
      <h2>Tilføj adminbruger</h2>
      <p>
        Her kan du tilføje en adminbruger og tildele dem en rolle baseret på hvad de skal have
        adgang til.
      </p>
      <button type="button" @click="showAddAdminModal = true" class="addAdminBtn">
        Tilføj adminbruger
      </button>
    </section>
    <hr />

    <section class="brugeroversigt">
      <h2>Adminliste</h2>
      <p>Dette er en oversigt over hvem der har admin adgang og deres rolle.</p>
      <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
      <p v-else-if="isLoading">Henter adminlisten...</p>

      <table v-else>
        <thead>
          <tr>
            <th>Navn</th>
            <th>E-mail</th>
            <th>Rolle</th>
            <th>Sidst aktiv</th>
            <th>Skift kodeord</th>
            <th>Handling</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="admin in admins" :key="admin.id">
            <td>{{ admin.name }}</td>
            <td>{{ admin.email }}</td>
            <td>{{ admin.role === 'ADMIN' ? 'Administrator' : 'Editor' }}</td>
            <td>
              {{
                admin.lastLoginAt ? new Date(admin.lastLoginAt).toLocaleString('da-DK') : 'Ukendt'
              }}
            </td>
            <td>
              <template v-if="admin.role !== 'ADMIN'">
                <span v-if="admin.mustChangePassword">Afventer</span>
                <button v-else type="button" @click="forcePasswordChange(admin)">
                  Tving skift
                </button>
              </template>
            </td>
            <td>
              <button v-if="admin.role !== 'ADMIN'" type="button" @click="deleteAdmin(admin)">
                Slet konto
              </button>
            </td>
          </tr>
          <tr v-if="admins.length === 0">
            <td colspan="6">Ingen administratorkonti endnu.</td>
          </tr>
        </tbody>
      </table>
    </section>
    <AddAdminModal
      v-if="showAddAdminModal"
      @close="showAddAdminModal = false"
      @created="loadAdmins"
    />
  </section>
</template>
