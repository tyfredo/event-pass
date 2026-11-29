export type Role = 'attendee' | 'organizer'

export interface UserProfile {
  uid: string
  name: string
  email: string
  role: Role
  createdAt: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  role: Role
  organizerCode?: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface ApiResponse<T> {
  data: T
}

export interface ApiErrorBody {
  message?: string
  error?: {
    code?: string
    message?: string
    details?: unknown
  }
}

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

export interface ApiRequestOptions {
  method?: HttpMethod
  body?: Record<string, unknown>
  query?: Record<string, string | number | boolean | undefined>
}

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}



export type IconName =
  | 'arrow-left'
  | 'arrow-right'
  | 'calendar'
  | 'chart'
  | 'check'
  | 'check-circle'
  | 'clock'
  | 'copy'
  | 'download'
  | 'edit'
  | 'inbox'
  | 'lock'
  | 'logout'
  | 'mail'
  | 'map-pin'
  | 'plus'
  | 'printer'
  | 'qr'
  | 'search'
  | 'shield'
  | 'sparkles'
  | 'ticket'
  | 'user'
  | 'users'
  | 'x-circle'
