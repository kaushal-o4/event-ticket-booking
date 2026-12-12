import { useState, type FormEvent } from 'react'
import { CATEGORIES, type Category, type EventInput, type EventItem } from '../api/types'
import { Button, ErrorMessage, Field, Input, Select } from './ui'

/** ISO timestamp -> value for <input type="datetime-local"> in the user's local time. */
export function isoToLocalInput(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** "YYYY-MM-DDTHH:mm" (local time, no zone) -> ISO timestamp in UTC. */
export function localInputToIso(value: string): string {
  return new Date(value).toISOString()
}

interface FormValues {
  code: string
  name: string
  venue: string
  category: Category
  description: string
  startsAt: string
  price: string
  seats: string
}

type Errors = Partial<Record<keyof FormValues, string>>

const CODE_PATTERN = /^[A-Z0-9-]{2,30}$/

function toFormValues(initial?: EventItem): FormValues {
  return {
    code: initial?.code ?? '',
    name: initial?.name ?? '',
    venue: initial?.venue ?? '',
    category: initial?.category ?? 'concert',
    description: initial?.description ?? '',
    startsAt: initial ? isoToLocalInput(initial.startsAt) : '',
    price: initial ? String(initial.price) : '',
    seats: initial ? String(initial.seatsAvailable) : '',
  }
}

function validate(values: FormValues, initialStartsAt: string): Errors {
  const errors: Errors = {}
  const code = values.code.trim().toUpperCase()
  if (!code) errors.code = 'Code is required'
  else if (!CODE_PATTERN.test(code)) errors.code = 'Use 2-30 letters, digits or dashes'
  if (!values.name.trim()) errors.name = 'Name is required'
  if (!values.venue.trim()) errors.venue = 'Venue is required'

  if (!values.startsAt) errors.startsAt = 'Date and time are required'
  else if (Number.isNaN(new Date(values.startsAt).getTime())) errors.startsAt = 'Enter a valid date and time'
  // An unchanged date on an existing (possibly past) event is fine: it will not be sent.
  else if (values.startsAt !== initialStartsAt && new Date(values.startsAt) <= new Date())
    errors.startsAt = 'Date must be in the future'

  if (values.price.trim() === '') errors.price = 'Price is required'
  else if (!Number.isFinite(Number(values.price)) || Number(values.price) < 0) errors.price = 'Price must be 0 or more'

  if (values.seats.trim() === '') errors.seats = 'Seats are required'
  else if (!Number.isInteger(Number(values.seats)) || Number(values.seats) < 0)
    errors.seats = 'Seats must be a whole number of 0 or more'
  return errors
}

function toEventInput(values: FormValues): EventInput {
  return {
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category,
    description: values.description.trim(),
    startsAt: localInputToIso(values.startsAt),
    price: Number(values.price),
    seatsAvailable: Number(values.seats),
  }
}

interface Props {
  initial?: EventItem
  onSubmit: (values: EventInput) => Promise<void>
  submitLabel: string
  onCancel?: () => void
}

/** Controlled create/edit form for an event, with client-side validation. */
export function EventForm({ initial, onSubmit, submitLabel, onCancel }: Props) {
  const [values, setValues] = useState<FormValues>(() => toFormValues(initial))
  const [errors, setErrors] = useState<Errors>({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const initialStartsAt = initial ? isoToLocalInput(initial.startsAt) : ''

  const set = (key: keyof FormValues) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [key]: e.target.value }))
    setErrors((errs) => ({ ...errs, [key]: undefined }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setServerError('')
    const found = validate(values, initialStartsAt)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    try {
      await onSubmit(toEventInput(values))
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  const control = (key: keyof FormValues) => ({
    id: `event-${key}`,
    value: values[key],
    onChange: set(key),
    'aria-invalid': Boolean(errors[key]) || undefined,
    'aria-describedby': errors[key] ? `event-${key}-error` : undefined,
  })

  const fieldError = (key: keyof FormValues) =>
    errors[key] ? (
      <p id={`event-${key}-error`} className="text-xs text-red-300">
        {errors[key]}
      </p>
    ) : null

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Code" htmlFor="event-code">
          <Input {...control('code')} placeholder="ROCK-2027" className="font-mono uppercase" autoComplete="off" />
          {fieldError('code')}
        </Field>
        <Field label="Category" htmlFor="event-category">
          <Select {...control('category')} className="capitalize">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c[0].toUpperCase() + c.slice(1)}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Name" htmlFor="event-name">
        <Input {...control('name')} placeholder="Arijit Singh Live" />
        {fieldError('name')}
      </Field>

      <Field label="Venue" htmlFor="event-venue">
        <Input {...control('venue')} placeholder="NSCI Dome, Mumbai" />
        {fieldError('venue')}
      </Field>

      <Field label="Description" htmlFor="event-description">
        <textarea
          {...control('description')}
          rows={3}
          placeholder="Optional details shown to attendees"
          className="w-full resize-y rounded-xl bg-slate-900 px-3 py-2 text-sm text-slate-100 ring-1 ring-slate-700 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </Field>

      <Field label="Date & time" htmlFor="event-startsAt">
        <Input {...control('startsAt')} type="datetime-local" className="[color-scheme:dark]" />
        {fieldError('startsAt')}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Price (₹)" htmlFor="event-price">
          <Input {...control('price')} type="number" inputMode="decimal" min={0} step="0.01" placeholder="0 for free" />
          {fieldError('price')}
        </Field>
        <Field label="Seats" htmlFor="event-seats">
          <Input {...control('seats')} type="number" inputMode="numeric" min={0} step={1} placeholder="100" />
          {fieldError('seats')}
        </Field>
      </div>

      <ErrorMessage>{serverError}</ErrorMessage>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  )
}
