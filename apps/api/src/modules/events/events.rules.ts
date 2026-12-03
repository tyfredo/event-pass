import { AppError } from '../../shared/errors.js';
import type { EventStatus } from './events.schema.js';

export function hasStarted(event: { startsAt: string }, now: number = Date.now()): boolean {
  const startsAt = Date.parse(event.startsAt);
  return Number.isFinite(startsAt) && startsAt <= now;
}

export function shouldAutoClose(event: { status: EventStatus; startsAt: string }, now: number = Date.now()): boolean {
  return event.status === 'open' && hasStarted(event, now);
}

export function assertCanOpen(event: { startsAt: string }, now: number = Date.now()): void {
  if (hasStarted(event, now)) {
    throw new AppError(
      409,
      'EVENT_ALREADY_STARTED',
      'No puedes abrir un evento cuya fecha ya pasó. Cambia la fecha de inicio para volver a abrirlo.'
    );
  }
}
