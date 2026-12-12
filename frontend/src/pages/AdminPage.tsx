import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../api/client'
import type { EventInput, EventItem } from '../api/types'
import { AddSeatsDialog } from '../components/AddSeatsDialog'
import { EventForm } from '../components/EventForm'
import { Badge, Button, EmptyState, ErrorMessage, Modal } from '../components/ui'
import { formatDateTime, formatPrice } from '../lib/eventRules'

/** Far enough back that the search returns past events too. */
const ALL_EVENTS_FROM = '2000-01-01T00:00:00.000Z'

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'seats'; event: EventItem }
  | { kind: 'delete'; event: EventItem }
  | null

/** Only the fields that differ from the original, for a partial PUT. */
function changedFields(original: EventItem, next: EventInput): Partial<EventInput> {
  const diff: Partial<EventInput> = {}
  for (const key of Object.keys(next) as (keyof EventInput)[]) {
    const changed =
      key === 'startsAt'
        ? new Date(next.startsAt).getTime() !== new Date(original.startsAt).getTime()
        : next[key] !== original[key]
    if (changed) Object.assign(diff, { [key]: next[key] })
  }
  return diff
}

function Stat({ label, value, tone = 'text-white' }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-2xl bg-slate-900/70 p-4 ring-1 ring-slate-800">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className={`mt-1 text-2xl font-bold ${tone}`}>{value.toLocaleString('en-IN')}</dd>
    </div>
  )
}

function SeatsBadge({ seats }: { seats: number }) {
  if (seats === 0) return <Badge tone="danger">Sold out</Badge>
  return <Badge tone={seats < 20 ? 'warning' : 'neutral'}>{seats} left</Badge>
}

function RowActions({ event, onOpen }: { event: EventItem; onOpen: (d: Dialog) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" className="px-3 py-1.5" aria-label={`Edit ${event.name}`} onClick={() => onOpen({ kind: 'edit', event })}>
        Edit
      </Button>
      <Button
        variant="secondary"
        className="px-3 py-1.5"
        aria-label={`Add seats to ${event.name}`}
        onClick={() => onOpen({ kind: 'seats', event })}
      >
        Add seats
      </Button>
      <Button variant="danger" className="px-3 py-1.5" aria-label={`Delete ${event.name}`} onClick={() => onOpen({ kind: 'delete', event })}>
        Delete
      </Button>
    </div>
  )
}

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[] | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [dialog, setDialog] = useState<Dialog>(null)
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    try {
      const all = await api.searchEvents({ from: ALL_EVENTS_FROM })
      setEvents([...all].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()))
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load events')
      setEvents((prev) => prev ?? [])
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const stats = useMemo(() => {
    const list = events ?? []
    return {
      count: list.length,
      seats: list.reduce((sum, e) => sum + e.seatsAvailable, 0),
      soldOut: list.filter((e) => e.seatsAvailable === 0).length,
    }
  }, [events])

  function open(next: Dialog) {
    setNotice('')
    setDeleteError('')
    setDialog(next)
  }

  async function finish(message: string) {
    setDialog(null)
    setNotice(message)
    await load()
  }

  async function handleCreate(values: EventInput) {
    const created = await api.createEvent(values)
    await finish(`Created ${created.name} (${created.code}).`)
  }

  async function handleEdit(original: EventItem, values: EventInput) {
    const diff = changedFields(original, values)
    if (Object.keys(diff).length === 0) {
      setDialog(null)
      setNotice('No changes to save.')
      return
    }
    const updated = await api.updateEvent(original.id, diff)
    await finish(`Saved changes to ${updated.name}.`)
  }

  async function handleDelete(event: EventItem) {
    setDeleting(true)
    setDeleteError('')
    try {
      await api.deleteEvent(event.id)
      await finish(`Deleted ${event.name}.`)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Could not delete the event')
    } finally {
      setDeleting(false)
    }
  }

  const now = new Date()

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">Admin</p>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">Manage events</h1>
          <p className="mt-1 text-sm text-slate-400">Create, edit and restock every event, including past ones.</p>
        </div>
        <Button onClick={() => open({ kind: 'create' })} className="self-start sm:self-auto">
          <span aria-hidden="true">＋</span> New event
        </Button>
      </header>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Events" value={stats.count} />
        <Stat label="Seats left" value={stats.seats} />
        <Stat label="Sold out" value={stats.soldOut} tone={stats.soldOut ? 'text-brand-400' : 'text-white'} />
      </dl>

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
      <ErrorMessage>{error}</ErrorMessage>

      {events === null ? (
        <div aria-busy="true" aria-label="Loading events" className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-slate-900 ring-1 ring-slate-800" />
          ))}
        </div>
      ) : events.length === 0 ? (
        !error && (
          <EmptyState title="No events yet">
            <p>Create your first event to open bookings.</p>
          </EmptyState>
        )
      ) : (
        <>
          {/* Mobile: cards */}
          <ul className="space-y-3 md:hidden">
            {events.map((e) => (
              <li key={e.id} className="rounded-2xl bg-slate-900/70 p-4 ring-1 ring-slate-800">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-slate-500">{e.code}</p>
                    <p className="truncate font-semibold text-white">{e.name}</p>
                    <p className="text-sm text-slate-400">{formatDateTime(e.startsAt)}</p>
                  </div>
                  <SeatsBadge seats={e.seatsAvailable} />
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-200">{formatPrice(e.price)}</span>
                  {new Date(e.startsAt) <= now && <Badge>Past</Badge>}
                </div>
                <div className="mt-3 border-t border-slate-800 pt-3">
                  <RowActions event={e} onOpen={open} />
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <div className="hidden overflow-x-auto rounded-2xl ring-1 ring-slate-800 md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Code</th>
                  <th scope="col" className="px-4 py-3 font-medium">Name</th>
                  <th scope="col" className="px-4 py-3 font-medium">Date</th>
                  <th scope="col" className="px-4 py-3 font-medium">Price</th>
                  <th scope="col" className="px-4 py-3 font-medium">Seats</th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 bg-slate-950/40">
                {events.map((e) => {
                  const past = new Date(e.startsAt) <= now
                  return (
                    <tr key={e.id} className={`transition hover:bg-slate-900/60 ${past ? 'text-slate-500' : ''}`}>
                      <td className="px-4 py-3 font-mono text-xs text-slate-400">{e.code}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-100">{e.name}</p>
                        <p className="text-xs capitalize text-slate-500">
                          {e.category} · {e.venue}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-300">
                        {formatDateTime(e.startsAt)} {past && <Badge>Past</Badge>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-300">{formatPrice(e.price)}</td>
                      <td className="px-4 py-3">
                        <SeatsBadge seats={e.seatsAvailable} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <RowActions event={e} onOpen={open} />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {dialog?.kind === 'create' && (
        <Modal title="New event" onClose={() => setDialog(null)}>
          <div className="-mx-1 max-h-[75vh] overflow-y-auto px-1">
            <EventForm submitLabel="Create event" onSubmit={handleCreate} onCancel={() => setDialog(null)} />
          </div>
        </Modal>
      )}

      {dialog?.kind === 'edit' && (
        <Modal title={`Edit ${dialog.event.name}`} onClose={() => setDialog(null)}>
          <div className="-mx-1 max-h-[75vh] overflow-y-auto px-1">
            <EventForm
              initial={dialog.event}
              submitLabel="Save changes"
              onSubmit={(values) => handleEdit(dialog.event, values)}
              onCancel={() => setDialog(null)}
            />
          </div>
        </Modal>
      )}

      {dialog?.kind === 'seats' && (
        <AddSeatsDialog
          event={dialog.event}
          onClose={() => setDialog(null)}
          onDone={(updated) => void finish(`${updated.name} now has ${updated.seatsAvailable} seats available.`)}
        />
      )}

      {dialog?.kind === 'delete' && (
        <Modal title="Delete event?" onClose={() => setDialog(null)}>
          <div className="space-y-4">
            <p className="text-sm text-slate-300">
              Permanently delete <span className="font-semibold text-white">{dialog.event.name}</span> (
              <span className="font-mono">{dialog.event.code}</span>)? This cannot be undone.
            </p>
            <ErrorMessage>{deleteError}</ErrorMessage>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setDialog(null)}>
                Keep event
              </Button>
              <Button variant="danger" disabled={deleting} onClick={() => handleDelete(dialog.event)}>
                {deleting ? 'Deleting…' : 'Delete event'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}
