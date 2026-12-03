import { beforeEach, describe, expect, it } from 'vitest'
import { InMemoryEventsRepository } from '../src/modules/events/events.repository.js'
import { assertCanOpen, hasStarted, shouldAutoClose } from '../src/modules/events/events.rules.js'
import { EventsService } from '../src/modules/events/events.service.js'
import { checkCanRegister } from '../src/modules/registrations/registration.rules.js'

const NOW = Date.parse('2026-12-03T18:00:00.000Z')
const HOUR = 60 * 60 * 1000
const iso = (offsetMs: number) => new Date(NOW + offsetMs).toISOString()

const baseEvent = {
  organizerId: 'org-a',
  description: '',
  location: 'Auditorio',
  capacity: 10,
  registeredCount: 2,
}

describe('reglas de fecha', () => {
  it('un evento cuya hora de inicio ya pasó cuenta como iniciado', () => {
    expect(hasStarted({ startsAt: iso(-1) }, NOW)).toBe(true)
    expect(hasStarted({ startsAt: iso(0) }, NOW)).toBe(true)
    expect(hasStarted({ startsAt: iso(HOUR) }, NOW)).toBe(false)
  })

  it('solo se cierra solo si está abierto y ya inició', () => {
    expect(shouldAutoClose({ status: 'open', startsAt: iso(-HOUR) }, NOW)).toBe(true)
    expect(shouldAutoClose({ status: 'closed', startsAt: iso(-HOUR) }, NOW)).toBe(false)
    expect(shouldAutoClose({ status: 'open', startsAt: iso(HOUR) }, NOW)).toBe(false)
  })

  it('no permite abrir un evento pasado', () => {
    expect(() => assertCanOpen({ startsAt: iso(-HOUR) }, NOW)).toThrow(
      expect.objectContaining({ statusCode: 409, code: 'EVENT_ALREADY_STARTED' }),
    )
    expect(() => assertCanOpen({ startsAt: iso(HOUR) }, NOW)).not.toThrow()
  })
})

describe('EventsService cierra los eventos pasados', () => {
  let repository: InMemoryEventsRepository
  let service: EventsService
  let pastId: string
  let futureId: string

  beforeEach(async () => {
    repository = new InMemoryEventsRepository(false)
    service = new EventsService(repository, () => NOW)
    pastId = (await repository.create({ ...baseEvent, title: 'Ayer', status: 'open', startsAt: iso(-24 * HOUR) })).id
    futureId = (await repository.create({ ...baseEvent, title: 'Mañana', status: 'open', startsAt: iso(24 * HOUR) })).id
  })

  it('al listar, cierra los pasados y lo guarda en el repositorio', async () => {
    const events = await service.listEvents()
    expect(events.find((event) => event.id === pastId)?.status).toBe('closed')
    expect(events.find((event) => event.id === futureId)?.status).toBe('open')
    expect((await repository.findById(pastId))?.status).toBe('closed')
  })

  it('el filtro de abiertos ya no incluye eventos pasados', async () => {
    const open = await service.listEvents('open')
    expect(open.map((event) => event.id)).toEqual([futureId])
    const closed = await service.listEvents('closed')
    expect(closed.map((event) => event.id)).toEqual([pastId])
  })

  it('al pedir el detalle o Mis eventos también se cierra', async () => {
    expect((await service.getEventById(pastId)).status).toBe('closed')
    const other = (await repository.create({ ...baseEvent, title: 'Hace 1 h', status: 'open', startsAt: iso(-HOUR) })).id
    const mine = await service.listOrganizerEvents('org-a')
    expect(mine.find((event) => event.id === other)?.status).toBe('closed')
  })

  it('rechaza reabrir un evento pasado', async () => {
    await expect(service.updateEventStatus(pastId, 'org-a', 'open')).rejects.toMatchObject({
      statusCode: 409,
      code: 'EVENT_ALREADY_STARTED',
    })
    await expect(service.updateEvent(pastId, 'org-a', { status: 'open' })).rejects.toMatchObject({
      code: 'EVENT_ALREADY_STARTED',
    })
  })

  it('permite editar otros datos de un evento pasado sin reabrirlo', async () => {
    const updated = await service.updateEvent(pastId, 'org-a', { title: 'Ayer (editado)' })
    expect(updated).toMatchObject({ title: 'Ayer (editado)', status: 'closed' })
  })

  it('permite reabrirlo si se le pone una fecha futura', async () => {
    const updated = await service.updateEvent(pastId, 'org-a', { status: 'open', startsAt: iso(48 * HOUR) })
    expect(updated.status).toBe('open')
  })

  it('cerrar un evento futuro sigue funcionando', async () => {
    expect((await service.updateEventStatus(futureId, 'org-a', 'closed')).status).toBe('closed')
  })
})

describe('inscripción a eventos pasados', () => {
  const event = { status: 'open' as const, capacity: 10, registeredCount: 0 }

  it('rechaza un evento que ya inició aunque siga abierto en la base', () => {
    expect(() => checkCanRegister({ ...event, startsAt: iso(-HOUR) }, false, NOW)).toThrow('EVENT_CLOSED')
  })

  it('permite un evento futuro', () => {
    expect(() => checkCanRegister({ ...event, startsAt: iso(HOUR) }, false, NOW)).not.toThrow()
  })
})
