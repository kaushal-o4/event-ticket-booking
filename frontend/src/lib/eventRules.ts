/**
 * Pure UI rules that mirror the backend's business rules, so buttons are
 * disabled before the user even tries. The API remains the source of truth.
 */

export interface Availability {
  bookable: boolean
  reason: 'Sold out' | 'Event started' | null
}

export function bookingAvailability(
  event: { startsAt: string; seatsAvailable: number },
  now: Date = new Date(),
): Availability {
  if (new Date(event.startsAt) <= now) return { bookable: false, reason: 'Event started' }
  if (event.seatsAvailable <= 0) return { bookable: false, reason: 'Sold out' }
  return { bookable: true, reason: null }
}

export function canCancelBooking(
  booking: { status: 'confirmed' | 'cancelled'; event: { startsAt: string } },
  now: Date = new Date(),
): boolean {
  return booking.status === 'confirmed' && new Date(booking.event.startsAt) > now
}

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatPrice(amount: number): string {
  return amount === 0 ? 'Free' : rupees.format(amount)
}

const dateTime = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso))
}
