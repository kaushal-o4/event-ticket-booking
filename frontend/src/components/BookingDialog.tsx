import { useState, type FormEvent } from 'react'
import { api, ApiError } from '../api/client'
import type { Booking, EventItem } from '../api/types'
import { formatDateTime, formatPrice } from '../lib/eventRules'
import { Button, ErrorMessage, Field, Modal } from './ui'

interface Props {
  event: EventItem
  onClose: () => void
  onBooked: (booking: Booking) => void
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/** Modal that lets the user choose a ticket quantity and confirm a booking. */
export function BookingDialog({ event, onClose, onBooked }: Props) {
  const max = Math.max(event.seatsAvailable, 1)
  const [tickets, setTickets] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const change = (value: number) => setTickets(clamp(Number.isFinite(value) ? value : 1, 1, max))

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const booking = await api.book(event.id, tickets)
      onBooked(booking)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
      setSubmitting(false)
    }
  }

  const stepClass =
    'grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-800 text-lg font-semibold text-slate-100 ring-1 ring-slate-700 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <Modal title={`Book ${event.name}`} onClose={submitting ? () => {} : onClose}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="rounded-xl bg-slate-950/60 p-4 text-sm ring-1 ring-slate-800">
          <p className="text-slate-300">{event.venue}</p>
          <p className="text-slate-400">{formatDateTime(event.startsAt)}</p>
          <p className="mt-2 text-slate-400">
            {formatPrice(event.price)} per ticket · {event.seatsAvailable} seats left
          </p>
        </div>

        <Field label="Tickets" htmlFor="booking-tickets">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Decrease tickets"
              className={stepClass}
              disabled={tickets <= 1 || submitting}
              onClick={() => change(tickets - 1)}
            >
              −
            </button>
            <input
              id="booking-tickets"
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              value={tickets}
              disabled={submitting}
              onChange={(e) => change(parseInt(e.target.value, 10))}
              className="h-11 w-full rounded-xl bg-slate-900 text-center text-lg font-semibold text-white ring-1 ring-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="button"
              aria-label="Increase tickets"
              className={stepClass}
              disabled={tickets >= max || submitting}
              onClick={() => change(tickets + 1)}
            >
              +
            </button>
          </div>
        </Field>

        <div className="flex items-center justify-between rounded-xl bg-brand-500/10 px-4 py-3 ring-1 ring-brand-500/20">
          <span className="text-sm text-slate-300">Total</span>
          <span data-testid="booking-total" aria-live="polite" className="text-xl font-bold text-white">
            {formatPrice(event.price * tickets)}
          </span>
        </div>

        <ErrorMessage>{error}</ErrorMessage>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Booking…' : `Confirm ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}`}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
