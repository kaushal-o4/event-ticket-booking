import { useState, type FormEvent } from 'react'
import { CATEGORIES, type EventSearch } from '../api/types'
import { Button, Field, Input, Select } from './ui'

interface FormState {
  name: string
  venue: string
  category: string
  from: string
  to: string
  minPrice: string
  maxPrice: string
}

const EMPTY: FormState = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' }

/** "2030-01-05" -> ISO timestamp for the start (or end) of that day in local time. */
function dayBoundary(value: string, end: boolean): string {
  const [y, m, d] = value.split('-').map(Number)
  const date = end ? new Date(y, m - 1, d, 23, 59, 59, 999) : new Date(y, m - 1, d, 0, 0, 0, 0)
  return date.toISOString()
}

function toSearch(form: FormState): EventSearch {
  const search: EventSearch = {}
  if (form.name.trim()) search.name = form.name.trim()
  if (form.venue.trim()) search.venue = form.venue.trim()
  if (form.category) search.category = form.category
  if (form.from) search.from = dayBoundary(form.from, false)
  if (form.to) search.to = dayBoundary(form.to, true)
  if (form.minPrice) search.minPrice = form.minPrice
  if (form.maxPrice) search.maxPrice = form.maxPrice
  return search
}

/** Filter bar: search by name, venue, category, date range and price range. */
export function EventFilters({ onSearch }: { onSearch: (filters: EventSearch) => void }) {
  const [form, setForm] = useState<FormState>(EMPTY)
  const set = (key: keyof FormState) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    onSearch(toSearch(form))
  }

  function handleReset() {
    setForm(EMPTY)
    onSearch({})
  }

  return (
    <form
      role="search"
      aria-label="Filter events"
      onSubmit={handleSubmit}
      className="grid gap-4 rounded-2xl bg-slate-900/70 p-4 ring-1 ring-slate-800 backdrop-blur sm:grid-cols-2 sm:p-5 lg:grid-cols-4"
    >
      <Field label="Name" htmlFor="filter-name">
        <Input id="filter-name" placeholder="e.g. Rock Night" value={form.name} onChange={set('name')} />
      </Field>
      <Field label="Venue" htmlFor="filter-venue">
        <Input id="filter-venue" placeholder="e.g. Arena" value={form.venue} onChange={set('venue')} />
      </Field>
      <Field label="Category" htmlFor="filter-category">
        <Select id="filter-category" value={form.category} onChange={set('category')} className="capitalize">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Min price" htmlFor="filter-min">
          <Input id="filter-min" type="number" min={0} placeholder="₹0" value={form.minPrice} onChange={set('minPrice')} />
        </Field>
        <Field label="Max price" htmlFor="filter-max">
          <Input id="filter-max" type="number" min={0} placeholder="Any" value={form.maxPrice} onChange={set('maxPrice')} />
        </Field>
      </div>
      <Field label="From" htmlFor="filter-from">
        <Input id="filter-from" type="date" value={form.from} onChange={set('from')} className="[color-scheme:dark]" />
      </Field>
      <Field label="To" htmlFor="filter-to">
        <Input
          id="filter-to"
          type="date"
          min={form.from || undefined}
          value={form.to}
          onChange={set('to')}
          className="[color-scheme:dark]"
        />
      </Field>
      <div className="flex items-end gap-2 sm:col-span-2">
        <Button type="submit" className="flex-1 sm:flex-none">
          Search
        </Button>
        <Button type="button" variant="secondary" onClick={handleReset}>
          Reset
        </Button>
      </div>
    </form>
  )
}
