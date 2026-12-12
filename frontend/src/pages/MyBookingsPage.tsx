import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { Booking } from '../api/types'
import { Badge, Button, EmptyState, ErrorMessage, Modal } from '../components/ui'
import { canCancelBooking, formatDateTime, formatPrice } from '../lib/eventRules'

const isPast = (b: Booking, now: Date) => new Date(b.event.startsAt) <= now

/** Upcoming confirmed bookings first (soonest first), then everything else (most recent first). */
function sortBookings(bookings: Booking[], now: Date): Booking[] {
  const rank = (b: Booking) => (b.status === 'confirmed' && !isPast(b, now) ? 0 : 1)
  return [...bookings].sort((a, b) => {
    const byRank = rank(a) - rank(b)
    if (byRank !== 0) return byRank
    const diff = new Date(a.event.startsAt).getTime() - new Date(b.event.startsAt).getTime()
    return rank(a) === 0 ? diff : -diff
  })
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl bg-slate-900/70 p-4 ring-1 ring-slate-800">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-1 text-2xl font-bold text-white">{value}</dd>
    </div>
  )
}

function SkeletonList() {
  return (
    <div aria-busy="true" aria-label="Loading bookings" className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-900 ring-1 ring-slate-800" />
      ))}
    </div>
  )
}

function BookingCard({ booking, now, onCancel }: { booking: Booking; now: Date; onCancel: (b: Booking) => void }) {
  const cancelled = booking.status === 'cancelled'
  const past = !cancelled && isPast(booking, now)
  return (
    <article
      className={`rounded-2xl bg-slate-900/70 p-5 ring-1 ring-slate-800 transition hover:ring-slate-700 ${
        cancelled ? 'opacity-70' : ''
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={cancelled ? 'neutral' : 'success'}>{cancelled ? 'Cancelled' : 'Confirmed'}</Badge>
            {past && <Badge tone="warning">Past</Badge>}
            <span className="text-xs capitalize text-slate-500">{booking.event.category}</span>
          </div>
          <h2 className="truncate text-lg font-semibold text-white">{booking.event.name}</h2>
          <p className="text-sm text-slate-400">
            {booking.event.venue} · <time dateTime={booking.event.startsAt}>{formatDateTime(booking.event.startsAt)}</time>
          </p>
        </div>
        {canCancelBooking(booking, now) && (
          <Button
            variant="danger"
            className="shrink-0 self-start"
            aria-label={`Cancel booking for ${booking.event.name}`}
            onClick={() => onCancel(booking)}
          >
            Cancel
          </Button>
        )}
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-800 pt-4 text-sm">
        <div>
          <dt className="text-xs text-slate-500">Tickets</dt>
          <dd className="font-medium text-slate-200">{booking.tickets}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Total</dt>
          <dd className="font-medium text-slate-200">{formatPrice(booking.totalPrice)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Booked</dt>
          <dd className="font-medium text-slate-200">
            <time dateTime={booking.bookedAt}>{formatDateTime(booking.bookedAt)}</time>
          </dd>
        </div>
      </dl>
    </article>
  )
}

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [toCancel, setToCancel] = useState<Booking | null>(null)
  const [cancelError, setCancelError] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    try {
      setBookings(await api.myBookings())
      setLoadError('')
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load your bookings')
      setBookings((prev) => prev ?? [])
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // Re-read the clock whenever bookings reload, so "Past" and Cancel stay accurate.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => new Date(), [bookings])
  const sorted = useMemo(() => (bookings ? sortBookings(bookings, now) : []), [bookings, now])
  const stats = useMemo(() => {
    const confirmed = sorted.filter((b) => b.status === 'confirmed')
    return {
      active: confirmed.filter((b) => !isPast(b, now)).length,
      tickets: confirmed.reduce((sum, b) => sum + b.tickets, 0),
      spent: confirmed.reduce((sum, b) => sum + b.totalPrice, 0),
    }
  }, [sorted, now])

  function closeDialog() {
    setToCancel(null)
    setCancelError('')
  }

  async function confirmCancel() {
    if (!toCancel) return
    setCancelling(true)
    setCancelError('')
    try {
      await api.cancelBooking(toCancel.id)
      setNotice(`Booking for ${toCancel.event.name} cancelled. Seats have been released.`)
      setToCancel(null)
      await load()
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : 'Could not cancel the booking')
    } finally {
      setCancelling(false)
    }
  }

  return (
    <section className="space-y-6">
      <header className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">My bookings</h1>
          <p className="mt-1 text-sm text-slate-400">Your tickets, past and upcoming.</p>
        </div>
        {bookings && bookings.length > 0 && (
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Stat label="Active bookings" value={stats.active} />
            <Stat label="Tickets" value={stats.tickets} />
            <Stat label="Total spent" value={formatPrice(stats.spent)} />
          </dl>
        )}
      </header>

      {notice && (
        <p
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300 ring-1 ring-emerald-500/30"
        >
          {notice}
          <button aria-label="Dismiss" className="text-emerald-300/70 hover:text-emerald-200" onClick={() => setNotice('')}>
            ✕
          </button>
        </p>
      )}
      <ErrorMessage>{loadError}</ErrorMessage>

      {bookings === null ? (
        <SkeletonList />
      ) : sorted.length === 0 ? (
        !loadError && (
          <EmptyState title="No bookings yet">
            <p>When you book tickets they will show up here.</p>
            <Link
              to="/"
              className="mt-4 inline-flex rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 hover:bg-brand-600"
            >
              Browse events
            </Link>
          </EmptyState>
        )
      ) : (
        <div className="space-y-3">
          {sorted.map((b) => (
            <BookingCard key={b.id} booking={b} now={now} onCancel={setToCancel} />
          ))}
        </div>
      )}

      {toCancel && (
        <Modal title="Cancel booking?" onClose={closeDialog}>
          <div className="space-y-4">
            <p className="text-sm text-slate-300">
              Cancel your {toCancel.tickets} {toCancel.tickets === 1 ? 'ticket' : 'tickets'} for{' '}
              <span className="font-semibold text-white">{toCancel.event.name}</span> on{' '}
              {formatDateTime(toCancel.event.startsAt)}? The seats will be released to other attendees.
            </p>
            <ErrorMessage>{cancelError}</ErrorMessage>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={closeDialog}>
                Keep booking
              </Button>
              <Button variant="danger" onClick={confirmCancel} disabled={cancelling}>
                {cancelling ? 'Cancelling…' : 'Yes, cancel'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}
