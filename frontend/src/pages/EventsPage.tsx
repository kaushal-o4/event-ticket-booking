import { useCallback, useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../api/client'
import type { Booking, EventItem, EventSearch } from '../api/types'
import { EventCard } from '../components/EventCard'
import { EventFilters } from '../components/EventFilters'
import { Button, EmptyState, ErrorMessage } from '../components/ui'
import { formatPrice } from '../lib/eventRules'

const hasFilters = (filters: EventSearch) => Object.values(filters).some(Boolean)

function CardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl bg-slate-900 ring-1 ring-slate-800" aria-hidden="true">
      <div className="h-1.5 bg-slate-800" />
      <div className="space-y-4 p-5">
        <div className="flex justify-between">
          <div className="h-5 w-20 rounded-full bg-slate-800" />
          <div className="h-5 w-24 rounded-full bg-slate-800" />
        </div>
        <div className="h-5 w-3/4 rounded bg-slate-800" />
        <div className="h-4 w-1/2 rounded bg-slate-800" />
        <div className="h-4 w-2/3 rounded bg-slate-800" />
        <div className="flex justify-between border-t border-slate-800 pt-4">
          <div className="h-6 w-20 rounded bg-slate-800" />
          <div className="h-9 w-20 rounded-xl bg-slate-800" />
        </div>
      </div>
    </div>
  )
}

export function EventsPage() {
  const [filters, setFilters] = useState<EventSearch>({})
  const [events, setEvents] = useState<EventItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const latestRequest = useRef(0)

  /** Fetches events for the given filters; stale responses from older requests are ignored. */
  const fetchEvents = useCallback(async (current: EventSearch) => {
    const requestId = ++latestRequest.current
    try {
      const result = hasFilters(current) ? await api.searchEvents(current) : await api.listEvents()
      if (requestId !== latestRequest.current) return
      setEvents(result)
      setError('')
    } catch (err) {
      if (requestId !== latestRequest.current) return
      setError(err instanceof ApiError ? err.message : 'Could not load events.')
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [])

  const load = useCallback(
    (current: EventSearch) => {
      setLoading(true)
      setError('')
      return fetchEvents(current)
    },
    [fetchEvents],
  )

  // Initial load; later loads are triggered by searching, retrying or booking.
  useEffect(() => {
    fetchEvents({})
  }, [fetchEvents])

  function handleSearch(next: EventSearch) {
    setFilters(next)
    load(next)
  }

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 6000)
    return () => clearTimeout(timer)
  }, [notice])

  function handleBooked(booking: Booking, event: EventItem) {
    const plural = booking.tickets === 1 ? 'ticket' : 'tickets'
    setNotice(`Booked ${booking.tickets} ${plural} for ${event.name} · ${formatPrice(booking.totalPrice)}`)
    fetchEvents(filters)
  }

  const filtered = hasFilters(filters)

  return (
    <div className="space-y-8">
      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600/30 via-slate-900 to-slate-900 p-6 ring-1 ring-slate-800 sm:p-10">
        <div aria-hidden="true" className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-500/20 blur-3xl" />
        <p className="text-sm font-medium uppercase tracking-widest text-brand-400">Showtime</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {filtered ? 'Search results' : 'Upcoming events'}
        </h1>
        <p className="mt-2 text-slate-300">
          {loading ? 'Finding events…' : `${events.length} ${events.length === 1 ? 'event' : 'events'} ${filtered ? 'match your filters' : 'on sale'}`}
        </p>
      </header>

      {notice && (
        <div
          role="status"
          className="flex items-start justify-between gap-4 rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200 ring-1 ring-emerald-500/30"
        >
          <span>✓ {notice}</span>
          <button aria-label="Dismiss" onClick={() => setNotice('')} className="text-emerald-300 hover:text-white">
            ✕
          </button>
        </div>
      )}

      <EventFilters onSearch={handleSearch} />

      {error ? (
        <div className="space-y-3">
          <ErrorMessage>{error}</ErrorMessage>
          <Button variant="secondary" onClick={() => load(filters)}>
            Try again
          </Button>
        </div>
      ) : loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading events">
          {Array.from({ length: 6 }, (_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : events.length === 0 ? (
        <EmptyState title={filtered ? 'No events match your filters' : 'No upcoming events yet'}>
          {filtered ? 'Try widening the dates or clearing a filter.' : 'Check back soon — new shows are added all the time.'}
        </EmptyState>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBooked={handleBooked} />
          ))}
        </div>
      )}
    </div>
  )
}
