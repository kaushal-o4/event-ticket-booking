import { useState, type FormEvent } from 'react'
import { api } from '../api/client'
import type { EventItem } from '../api/types'
import { Button, ErrorMessage, Field, Input, Modal } from './ui'

interface Props {
  event: EventItem
  onClose: () => void
  /** Called with the updated event once the admin acknowledges the new total. */
  onDone: (event: EventItem) => void
}

/** Modal to top up an event's seat inventory. */
export function AddSeatsDialog({ event, onClose, onDone }: Props) {
  const [seats, setSeats] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [updated, setUpdated] = useState<EventItem | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const n = Number(seats)
    if (seats.trim() === '' || !Number.isInteger(n) || n < 1) {
      setError('Enter a whole number of 1 or more')
      return
    }
    setSaving(true)
    setError('')
    try {
      setUpdated(await api.addSeats(event.id, n))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add seats')
    } finally {
      setSaving(false)
    }
  }

  if (updated) {
    return (
      <Modal title={`Add seats · ${event.name}`} onClose={() => onDone(updated)}>
        <div className="space-y-4">
          <p role="status" className="rounded-xl bg-emerald-500/10 px-3 py-3 text-sm text-emerald-300 ring-1 ring-emerald-500/30">
            Seats added. <span className="font-semibold">{updated.seatsAvailable}</span> seats are now available.
          </p>
          <div className="flex justify-end">
            <Button onClick={() => onDone(updated)}>Done</Button>
          </div>
        </div>
      </Modal>
    )
  }

  return (
    <Modal title={`Add seats · ${event.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <p className="text-sm text-slate-400">
          Currently <span className="font-semibold text-slate-200">{event.seatsAvailable}</span> seats available.
        </p>
        <Field label="Seats to add" htmlFor="add-seats">
          <Input
            id="add-seats"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            autoFocus
            value={seats}
            onChange={(e) => {
              setSeats(e.target.value)
              setError('')
            }}
            placeholder="50"
          />
        </Field>
        <ErrorMessage>{error}</ErrorMessage>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Adding…' : 'Add seats'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
