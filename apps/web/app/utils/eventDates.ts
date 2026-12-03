export function hasStarted(startsAt: string, now: number = Date.now()): boolean {
  const time = Date.parse(startsAt)
  return Number.isFinite(time) && time <= now
}

export function isFinished(event: { status: string; startsAt: string }, now: number = Date.now()): boolean {
  return event.status === 'closed' && hasStarted(event.startsAt, now)
}
