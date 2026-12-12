import { useState } from 'react'
import type { Booking, Category, EventItem } from '../api/types'
import { bookingAvailability, formatDateTime, formatPrice } from '../lib/eventRules'
import { BookingDialog } from './BookingDialog'
import { Badge, Button } from './ui'

/** Each category gets its own accent strip so the grid is easy to scan. */
const accents: Record<Category, string> = {
  concert: 'from-rose-500 via-fuchsia-500 to-purple-500',
  conference: 'from-sky-500 via-cyan-400 to-teal-400',
  sports: 'from-emerald-500 via-lime-400 to-yellow-400',
  theatre: 'from-amber-500 via-orange-500 to-red-500',
  comedy: 'from-yellow-400 via-amber-400 to-orange-400',
  festival: 'from-pink-500 via-rose-500 to-orange-400',
}

interface Props {
  event: EventItem
  onBooked: (booking: Booking, event: EventItem) => void
}

export function EventCard({ event, onBooked }: Props) {
  const [open, setOpen] = useState(false)
  const { bookable, reason } = bookingAvailability(event)
  const soldOut = event.seatsAvailable <= 0
  const fewLeft = !soldOut && event.seatsAvailable < 10

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl bg-slate-900 ring-1 ring-slate-800 transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-500/10 hover:ring-slate-700">
      <div aria-hidden="true" className={`h-1.5 bg-gradient-to-r ${accents[event.category] ?? accents.concert}`} />

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <Badge tone="brand">
            <span className="capitalize">{event.category}</span>
          </Badge>
          {soldOut ? (
            <Badge tone="danger">Sold out</Badge>
          ) : (
            <Badge tone={fewLeft ? 'warning' : 'success'}>{event.seatsAvailable} seats left</Badge>
          )}
        </div>

        <div className="space-y-1">
          <h3 className="text-lg font-semibold leading-snug text-white">{event.name}</h3>
          <p className="flex items-center gap-1.5 text-sm text-slate-400">
            <span aria-hidden="true">📍</span>
            <span>{event.venue}</span>
          </p>
          <p className="flex items-center gap-1.5 text-sm text-slate-400">
            {/* Inline SVG: the 🗓 emoji rendered as a boxed "1" on Windows fonts. */}
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-brand-400" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M16 3v4M8 3v4M3 10h18" />
            </svg>
            <time dateTime={event.startsAt}>{formatDateTime(event.startsAt)}</time>
          </p>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-800 pt-4">
          <div>
            <p className="text-xl font-bold text-white">{formatPrice(event.price)}</p>
            <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">{event.code}</p>
          </div>
          <Button
            disabled={!bookable}
            onClick={() => setOpen(true)}
            aria-label={bookable ? `Book ${event.name}` : `${reason}: ${event.name}`}
          >
            {bookable ? 'Book' : reason}
          </Button>
        </div>
      </div>

      {open && (
        <BookingDialog
          event={event}
          onClose={() => setOpen(false)}
          onBooked={(booking) => {
            setOpen(false)
            onBooked(booking, event)
          }}
        />
      )}
    </article>
  )
}
