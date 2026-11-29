<script setup lang="ts">
import UiIcon from '~/components/ui/Icon.vue'
import type { IconName } from '~/types'

interface NavLink {
  to: string
  label: string
  icon: IconName
}

const auth = useAuthStore()
const menuOpen = ref(false)
const loggingOut = ref(false)
const route = useRoute()

const links = computed<NavLink[]>(() => {
  if (auth.isOrganizer) {
    return [
      { to: '/organizer/events', label: 'Mis eventos', icon: 'calendar' },
      { to: '/organizer/events/new', label: 'Crear evento', icon: 'plus' },
    ]
  }
  if (auth.isAttendee) {
    return [
      { to: '/events', label: 'Eventos', icon: 'calendar' },
      { to: '/my-registrations', label: 'Mis inscripciones', icon: 'ticket' },
    ]
  }
  return [{ to: '/events', label: 'Eventos', icon: 'calendar' }]
})

const roleLabel = computed(() => (auth.isOrganizer ? 'Organizador' : 'Asistente'))

const initials = computed(() => {
  const parts = (auth.user?.name ?? '').trim().split(/\s+/).filter(Boolean)
  return parts
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')
})

const fullWidth = computed(() => Boolean(route.meta.fullWidth))
const year = new Date().getFullYear()

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
  },
)

async function handleLogout() {
  loggingOut.value = true
  try {
    await auth.logout()
    await navigateTo('/login')
  } finally {
    loggingOut.value = false
  }
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-slate-50 text-slate-900">
    <header class="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-lg">
      <nav class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6" aria-label="Principal">
        <NuxtLink to="/" class="group flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900">
          <span
            aria-hidden="true"
            class="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-600/30 transition group-hover:scale-105"
          >
            <UiIcon name="ticket" :size="18" :stroke-width="2" />
          </span>
          <span>Event<span class="text-indigo-600">Pass</span></span>
        </NuxtLink>

        <button
          type="button"
          class="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 md:hidden"
          :aria-expanded="menuOpen"
          aria-controls="main-menu"
          aria-label="Abrir menú"
          @click="menuOpen = !menuOpen"
        >
          <span aria-hidden="true" class="block text-xl leading-none">&#9776;</span>
        </button>

        <div
          id="main-menu"
          class="absolute inset-x-0 top-full flex-col gap-4 border-b border-slate-200 bg-white px-4 py-4 shadow-lg md:static md:flex md:flex-1 md:flex-row md:items-center md:justify-between md:border-0 md:bg-transparent md:p-0 md:shadow-none"
          :class="menuOpen ? 'flex' : 'hidden'"
        >
          <ul class="flex flex-col gap-1 md:ml-6 md:flex-row md:items-center">
            <li v-for="link in links" :key="link.to">
              <NuxtLink
                :to="link.to"
                exact-active-class="!bg-indigo-50 !text-indigo-700"
                class="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <UiIcon :name="link.icon" :size="17" />
                {{ link.label }}
              </NuxtLink>
            </li>
          </ul>

          <div v-if="auth.ready" class="flex flex-col gap-3 md:flex-row md:items-center">
            <template v-if="auth.isAuthenticated">
              <div class="flex items-center gap-2.5 text-sm">
                <span
                  aria-hidden="true"
                  class="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-indigo-100 to-sky-100 text-xs font-bold text-indigo-700 ring-2 ring-white"
                >
                  {{ initials }}
                </span>
                <div class="leading-tight">
                  <p class="font-semibold text-slate-800">{{ auth.user?.name }}</p>
                  <p class="text-xs font-medium" :class="auth.isOrganizer ? 'text-indigo-600' : 'text-emerald-600'">
                    {{ roleLabel }}
                  </p>
                </div>
              </div>
              <UiButton variant="secondary" size="sm" :loading="loggingOut" @click="handleLogout">
                <UiIcon v-if="!loggingOut" name="logout" :size="16" />
                Salir
              </UiButton>
            </template>
            <template v-else>
              <UiButton variant="ghost" size="sm" to="/login">Iniciar sesión</UiButton>
              <UiButton size="sm" to="/register">Crear cuenta</UiButton>
            </template>
          </div>
        </div>
      </nav>
    </header>

    <main :class="fullWidth ? 'flex-1' : 'mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12'">
      <slot />
    </main>

    <footer class="border-t border-slate-200 bg-white">
      <div class="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm sm:grid-cols-[1fr_auto] sm:items-center sm:px-6">
        <div class="space-y-1">
          <p class="flex items-center gap-2 font-extrabold text-slate-900">
            <span class="grid h-7 w-7 place-items-center rounded-lg bg-indigo-600 text-white" aria-hidden="true">
              <UiIcon name="ticket" :size="14" :stroke-width="2" />
            </span>
            <span>Event<span class="text-indigo-600">Pass</span></span>
          </p>
          <p class="text-slate-500">Inscripciones, pases con QR y control de acceso para tus eventos.</p>
        </div>
        <div class="flex flex-wrap items-center gap-x-5 gap-y-2 text-slate-500">
          <NuxtLink to="/events" class="transition hover:text-indigo-600">Eventos</NuxtLink>
          <NuxtLink v-if="!auth.isAuthenticated" to="/register" class="transition hover:text-indigo-600">Crear cuenta</NuxtLink>
          <span>&copy; {{ year }} EventPass</span>
        </div>
      </div>
    </footer>
  </div>
</template>
