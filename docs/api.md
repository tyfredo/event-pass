# EventPass API

Base local: `http://localhost:4000/api` · Formato: `application/json`  
Rutas protegidas: header `Authorization: Bearer <token de Firebase>` (en desarrollo también admite tokens *mock*).

---

## Inscripciones

| Método | Ruta | Rol | Respuesta |
|---|---|---|---|
| POST | `/registrations` | attendee | `201 { data: Registration }` |
| GET | `/registrations/me` | attendee | `200 { data: Registration[] }` |
| GET | `/registrations/:id` | attendee (dueño) | `200 { data: Pass }` |
| PATCH | `/registrations/:id/cancel` | attendee (dueño) | `200 { data: Registration }` |
| GET | `/events/:id/registrations` | organizer (dueño) | `200 { data: Registration[] }` |

**POST /registrations** — body `{ "eventId": "abc123" }`

```json
{
  "data": {
    "id": "abc123_uidAna",
    "eventId": "abc123",
    "attendeeId": "uidAna",
    "attendeeName": "ana",
    "attendeeEmail": "ana@test.com",
    "eventTitle": "Evento de prueba",
    "folio": "EVP-2026-A3F9C1",
    "status": "active",
    "createdAt": "2026-11-15T19:20:11.000Z"
  }
}
```
Errores (`{ "message": "CODIGO" `):

| Código | HTTP | Cuándo |
|---|---|---|
| `EVENT_NOT_FOUND` | 404 | El evento no existe |
| `EVENT_CLOSED` | 409 | El evento está cerrado |
| `EVENT_FULL` | 409 | Ya no hay lugares |
| `ALREADY_REGISTERED` | 409 | Ya está inscrito a ese evento |
| `NOT_EVENT_OWNER` | 403 | El organizador no es dueño del evento |

---

**GET /registrations/:id** — devuelve el pase de una inscripción propia. El `:id` tiene el formato `{eventId}_{uid}`.

```json
{
  "data": {
    "id": "abc123_uidAna",
    "folio": "EVP-2026-A3F9C1",
    "status": "active",
    "eventId": "abc123",
    "eventTitle": "Evento de prueba",
    "eventStartsAt": "2026-12-01T10:00:00.000Z",
    "eventLocation": "Auditorio A",
    "attendeeName": "ana"
  }
}
```
La forma coincide con el tipo `Pass` de la web (`apps/web/app/types/pass.ts`).

Errores (`{ "error": { "code", "message" } }`):

| Código | HTTP | Cuándo |
|---|---|---|
| `UNAUTHORIZED` | 401 | Sin token o token inválido |
| `FORBIDDEN` | 403 | El rol no es `attendee` |
| `NOT_REGISTRATION_OWNER` | 403 | La inscripción es de otro usuario |
| `REGISTRATION_NOT_FOUND` | 404 | No existe la inscripción |
| `EVENT_NOT_FOUND` | 404 | El evento de la inscripción ya no existe |

---

**PATCH /registrations/:id/cancel** — cancela una inscripción propia. Sin body.

En una sola transacción pasa la inscripción a `cancelled`, guarda `cancelledAt` y resta 1 a `registeredCount` del evento (nunca por debajo de 0), así el lugar queda libre. Después de cancelar, el asistente puede volver a inscribirse al mismo evento y recibe un folio nuevo.

```json
{
  "data": {
    "id": "abc123_uidAna",
    "eventId": "abc123",
    "attendeeId": "uidAna",
    "attendeeName": "ana",
    "attendeeEmail": "ana@test.com",
    "eventTitle": "Evento de prueba",
    "folio": "EVP-2026-A3F9C1",
    "status": "cancelled",
    "createdAt": "2026-11-15T19:20:11.000Z"
  }
}
```

Errores (`{ "error": { "code", "message" } }`):

| Código | HTTP | Cuándo |
|---|---|---|
| `UNAUTHORIZED` | 401 | Sin token o token inválido |
| `FORBIDDEN` | 403 | El rol no es `attendee` |
| `NOT_REGISTRATION_OWNER` | 403 | La inscripción es de otro usuario |
| `REGISTRATION_NOT_FOUND` | 404 | No existe la inscripción |
| `ALREADY_CANCELLED` | 409 | La inscripción ya estaba cancelada |

> Nota: estos errores se unificarán al formato `{ error: { code, message } }` en `fix/auth-errors`.

## Check-in y reportes (semana 3)

Los tres endpoints son solo para el **organizador dueño del evento** (`Authorization: Bearer <token>` con rol `organizer`). Los errores usan el formato `{ "error": { "code", "message" } }`.

| Método | Ruta | Rol | Respuesta |
|---|---|---|---|
| POST | `/check-in` | organizer (dueño) | `201 { data: CheckinResult }` |
| GET | `/events/:id/report` | organizer (dueño) | `200 { data: EventReport }` |
| GET | `/events/:id/checkins` | organizer (dueño) | `200 { data: CheckinEntry[] }` |

---

**POST /check-in**: valida el pase de un asistente en la entrada. Body:

```json
{ "eventId": "evt-casi-lleno", "folio": "EVP-2026-SEED01" }
```

El folio se normaliza a mayúsculas. En una transacción de Firestore busca la inscripción por `eventId` y `folio`, valida, crea `checkins/{registrationId}` y guarda `checkedInAt` en la inscripción.

```json
{
  "data": {
    "registrationId": "evt-casi-lleno_uidAna",
    "folio": "EVP-2026-SEED01",
    "attendeeName": "Ana Asistente",
    "checkedInAt": "2026-12-01T09:05:00.000Z"
  }
}
```

| Código | HTTP | Cuándo |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Falta `eventId` o `folio` |
| `UNAUTHORIZED` | 401 | Sin token o token inválido |
| `FORBIDDEN` | 403 | El rol no es `organizer` |
| `NOT_EVENT_OWNER` | 403 | El organizador no es dueño del evento |
| `EVENT_NOT_FOUND` | 404 | El evento no existe |
| `FOLIO_NOT_FOUND` | 404 | El folio no pertenece a este evento |
| `REGISTRATION_CANCELLED` | 409 | La inscripción está cancelada |
| `ALREADY_CHECKED_IN` | 409 | El pase ya se usó (segundo escaneo) |

---

**GET /events/:id/report**: números de asistencia del evento y la lista de asistentes con su estado.

Cómo se calcula:

| Campo | Cálculo |
|---|---|
| `registered` | Inscripciones **activas** del evento (`registrations` con `status: "active"`) |
| `cancelled` | Inscripciones con `status: "cancelled"` |
| `checkedIn` | Inscripciones activas que tienen documento en `checkins` |
| `pending` | `registered - checkedIn` |
| `attendanceRate` | `checkedIn / registered × 100`, redondeado a un decimal (`0` si no hay inscritos) |

Un check-in de una inscripción que después se canceló no cuenta como ingreso. En `attendees`, `status` vale `checked_in`, `pending` o `cancelled`, y la lista viene ordenada: primero los que ingresaron (el más reciente arriba), luego los pendientes y al final los cancelados.

```json
{
  "data": {
    "eventId": "evt-casi-lleno",
    "eventTitle": "Taller de Docker",
    "capacity": 3,
    "registered": 2,
    "cancelled": 0,
    "checkedIn": 1,
    "pending": 1,
    "attendanceRate": 50,
    "attendees": [
      {
        "registrationId": "evt-casi-lleno_uidAna",
        "attendeeName": "Ana Asistente",
        "attendeeEmail": "ana@eventpass.test",
        "folio": "EVP-2026-SEED01",
        "status": "checked_in",
        "checkedInAt": "2026-12-01T09:05:00.000Z"
      },
      {
        "registrationId": "evt-casi-lleno_uidBeto",
        "attendeeName": "Beto Asistente",
        "attendeeEmail": "beto@eventpass.test",
        "folio": "EVP-2026-SEED02",
        "status": "pending",
        "checkedInAt": null
      }
    ]
  }
}
```

---

**GET /events/:id/checkins**: accesos registrados del evento, del más reciente al más antiguo.

```json
{
  "data": [
    {
      "registrationId": "evt-casi-lleno_uidAna",
      "folio": "EVP-2026-SEED01",
      "attendeeName": "Ana Asistente",
      "attendeeEmail": "ana@eventpass.test",
      "checkedInAt": "2026-12-01T09:05:00.000Z",
      "checkedInBy": "uidOlivia"
    }
  ]
}
```

Errores de `/report` y `/checkins`:

| Código | HTTP | Cuándo |
|---|---|---|
| `UNAUTHORIZED` | 401 | Sin token o token inválido |
| `FORBIDDEN` | 403 | El rol no es `organizer` |
| `NOT_EVENT_OWNER` | 403 | El organizador no es dueño del evento |
| `EVENT_NOT_FOUND` | 404 | El evento no existe |

## Módulo de Eventos

### Autenticación y Roles

Los endpoints protegidos requieren el encabezado HTTP `Authorization`:

```http
Authorization: Bearer <token>