<script setup lang="ts">
import AuthShell from '~/components/auth/AuthShell.vue'
import UiIcon from '~/components/ui/Icon.vue'
import type { IconName, Role } from '~/types'

definePageMeta({ middleware: 'guest' })
useHead({ title: 'Crear cuenta · EventPass' })

const auth = useAuthStore()
const route = useRoute()

const roleOptions: Array<{ value: Role; title: string; text: string; icon: IconName }> = [
  { value: 'attendee', title: 'Asistente', text: 'Quiero inscribirme a eventos', icon: 'ticket' },
  { value: 'organizer', title: 'Organizador', text: 'Quiero crear y gestionar eventos', icon: 'calendar' },
]

const form = reactive({
  name: '',
  email: '',
  password: '',
  role: 'attendee' as Role,
  organizerCode: '',
})
const errors = reactive({
  name: '',
  email: '',
  password: '',
  organizerCode: '',
})
const errorMessage = ref('')
const submitting = ref(false)

const isOrganizer = computed(() => form.role === 'organizer')

watch(
  () => form.role,
  () => {
    form.organizerCode = ''
    errors.organizerCode = ''
  },
)

function validate() {
  errors.name = form.name.trim().length >= 2 ? '' : 'El nombre debe tener al menos 2 caracteres.'
  errors.email = /^\S+@\S+\.\S+$/.test(form.email.trim()) ? '' : 'Escribe un correo válido.'
  errors.password = form.password.length >= 6 ? '' : 'La contraseña debe tener al menos 6 caracteres.'
  errors.organizerCode = isOrganizer.value && !form.organizerCode.trim() ? 'Escribe el código de organizador.' : ''
  return !errors.name && !errors.email && !errors.password && !errors.organizerCode
}

async function handleSubmit() {
  errorMessage.value = ''
  if (!validate()) return

  submitting.value = true
  try {
    await auth.register({
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      role: form.role,
      ...(isOrganizer.value ? { organizerCode: form.organizerCode.trim() } : {}),
    })
    await navigateTo(safeRedirect(route.query.redirect) ?? homeForRole(auth.role), { replace: true })
  } catch (error) {
    errorMessage.value = authErrorMessage(error)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AuthShell title="Crea tu cuenta" subtitle="Elige tu rol para ver las opciones que te corresponden.">
    <form class="space-y-5" novalidate @submit.prevent="handleSubmit">
      <UiAlert v-if="errorMessage" variant="error">{{ errorMessage }}</UiAlert>

      <fieldset>
        <legend class="field-label">¿Cómo usarás EventPass?</legend>
        <div class="grid gap-3 sm:grid-cols-2">
          <label
            v-for="option in roleOptions"
            :key="option.value"
            class="relative flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-300"
            :class="form.role === option.value ? 'border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500' : 'border-slate-200 hover:border-slate-300'"
          >
            <input v-model="form.role" type="radio" name="role" :value="option.value" class="sr-only" />
            <span
              class="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
              :class="form.role === option.value ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'"
            >
              <UiIcon :name="option.icon" :size="20" />
            </span>
            <span>
              <span class="block text-sm font-bold text-slate-900">{{ option.title }}</span>
              <span class="block text-xs text-slate-500">{{ option.text }}</span>
            </span>
          </label>
        </div>
      </fieldset>

      <UiInput v-model="form.name" label="Nombre completo" autocomplete="name" required :error="errors.name" />
      <UiInput
        v-model="form.email"
        label="Correo"
        type="email"
        autocomplete="email"
        placeholder="tu@correo.com"
        required
        :error="errors.email"
      />
      <UiInput
        v-model="form.password"
        label="Contraseña"
        type="password"
        autocomplete="new-password"
        hint="Mínimo 6 caracteres."
        required
        :error="errors.password"
      />
      <UiInput
        v-if="isOrganizer"
        v-model="form.organizerCode"
        label="Código de organizador"
        autocomplete="off"
        hint="Te lo proporciona el administrador de EventPass."
        required
        :error="errors.organizerCode"
      />

      <UiButton type="submit" size="lg" block :loading="submitting">
        {{ submitting ? 'Creando cuenta...' : 'Crear cuenta' }}
      </UiButton>
    </form>

    <template #footer>
      ¿Ya tienes cuenta?
      <NuxtLink
        :to="{ path: '/login', query: route.query.redirect ? { redirect: route.query.redirect } : {} }"
        class="font-bold text-indigo-600 hover:text-indigo-700"
      >
        Inicia sesión
      </NuxtLink>
    </template>
  </AuthShell>
</template>
