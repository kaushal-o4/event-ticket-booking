import { describe, expect, it } from 'vitest'
import { bookingAvailability, canCancelBooking, formatPrice } from './eventRules'

const now = new Date('2027-01-01T10:00:00Z')
const event = (overrides = {}) => ({ startsAt: '2027-01-05T18:00:00Z', seatsAvailable: 20, ...overrides })

describe('bookingAvailability', () => {
  it('is bookable when the event is upcoming and has seats', () => {
    expect(bookingAvailability(event(), now)).toEqual({ bookable: true, reason: null })
  })

  it('is not bookable when sold out', () => {
    expect(bookingAvailability(event({ seatsAvailable: 0 }), now)).toEqual({ bookable: false, reason: 'Sold out' })
  })

  it('is not bookable once the event has started', () => {
    expect(bookingAvailability(event({ startsAt: '2027-01-01T10:00:00Z' }), now)).toEqual({
      bookable: false,
      reason: 'Event started',
    })
  })

  it('reports "started" before "sold out" when both apply', () => {
    expect(bookingAvailability(event({ startsAt: '2026-12-31T00:00:00Z', seatsAvailable: 0 }), now).reason).toBe(
      'Event started',
    )
  })
})

describe('canCancelBooking', () => {
  const booking = (overrides = {}) => ({ status: 'confirmed' as const, event: { startsAt: '2027-01-05T18:00:00Z' }, ...overrides })

  it('allows cancelling a confirmed booking for an upcoming event', () => {
    expect(canCancelBooking(booking(), now)).toBe(true)
  })

  it('does not allow cancelling twice', () => {
    expect(canCancelBooking(booking({ status: 'cancelled' }), now)).toBe(false)
  })

  it('does not allow cancelling after the event started', () => {
    expect(canCancelBooking(booking({ event: { startsAt: '2027-01-01T09:00:00Z' } }), now)).toBe(false)
  })
})

describe('formatPrice', () => {
  it('formats rupees with Indian grouping', () => {
    expect(formatPrice(149999.5)).toBe('₹1,49,999.50')
  })

  it('shows free events as Free', () => {
    expect(formatPrice(0)).toBe('Free')
  })
})
