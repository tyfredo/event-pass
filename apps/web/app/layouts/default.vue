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
  <div class="flex min-h-screen flex-col text-slate-900">
    <header class="sticky top-0 z-30 px-3 pt-3 sm:px-6 sm:pt-4">
      <nav class="glass relative mx-auto flex max-w-5xl items-center justify-between gap-4 rounded-full py-2 pr-2 pl-4 sm:pl-5" aria-label="Principal">
        <NuxtLink to="/" class="group flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900">
          <span
            aria-hidden="true"
            class="grid h-8 w-8 place-items-center rounded-full bg-slate-900 text-white transition group-hover:scale-105"
          >
            <UiIcon name="ticket" :size="18" :stroke-width="2" />
          </span>
          <span>EventPass</span>
        </NuxtLink>

        <button
          type="button"
          class="rounded-full p-2 text-slate-700 transition hover:bg-white/60 md:hidden"
          :aria-expanded="menuOpen"
          aria-controls="main-menu"
          aria-label="Abrir menú"
          @click="menuOpen = !menuOpen"
        >
          <span aria-hidden="true" class="block text-xl leading-none">&#9776;</span>
        </button>

        <div
          id="main-menu"
          class="absolute inset-x-0 top-full mt-2 flex-col gap-4 rounded-3xl bg-white/90 p-4 shadow-xl ring-1 ring-white/80 backdrop-blur-2xl md:static md:mt-0 md:flex md:flex-1 md:flex-row md:items-center md:justify-between md:rounded-none md:bg-transparent md:p-0 md:shadow-none md:ring-0 md:backdrop-blur-none"
          :class="menuOpen ? 'flex' : 'hidden'"
        >
          <ul class="flex flex-col gap-1 md:ml-6 md:flex-row md:items-center">
            <li v-for="link in links" :key="link.to">
              <NuxtLink
                :to="link.to"
                exact-active-class="!bg-white/80 !text-slate-900 shadow-sm"
                class="flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white/60 hover:text-slate-900"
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
                  class="grid h-9 w-9 place-items-center rounded-full bg-white/80 text-xs font-bold text-slate-800 ring-1 ring-white"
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

    <footer class="mt-8 border-t border-white/50 bg-white/30 backdrop-blur-xl">
      <div class="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm sm:grid-cols-[1fr_auto] sm:items-center sm:px-6">
        <div class="space-y-1">
          <p class="flex items-center gap-2 font-extrabold text-slate-900">
            <span class="grid h-7 w-7 place-items-center rounded-full bg-slate-900 text-white" aria-hidden="true">
              <UiIcon name="ticket" :size="14" :stroke-width="2" />
            </span>
            <span>EventPass</span>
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
