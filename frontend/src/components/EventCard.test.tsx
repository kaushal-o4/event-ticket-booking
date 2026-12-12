import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { EventItem } from '../api/types'
import { formatPrice } from '../lib/eventRules'
import { EventCard } from './EventCard'

const inOneWeek = () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
const yesterday = () => new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 1,
    code: 'EVT-ROCK-01',
    name: 'Rock Night',
    venue: 'Arena Hall',
    category: 'concert',
    description: 'Loud guitars',
    startsAt: inOneWeek(),
    price: 1500,
    seatsAvailable: 42,
    ...overrides,
  }
}

afterEach(cleanup)

describe('EventCard', () => {
  it('renders the event details', () => {
    render(<EventCard event={makeEvent()} onBooked={() => {}} />)

    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument()
    expect(screen.getByText('Arena Hall')).toBeInTheDocument()
    expect(screen.getByText('EVT-ROCK-01')).toBeInTheDocument()
    expect(screen.getByText(/concert/i)).toBeInTheDocument()
    expect(screen.getByText(formatPrice(1500))).toBeInTheDocument()
    expect(screen.getByText(/42 seats left/i)).toBeInTheDocument()
  })

  it('enables Book for an upcoming event with seats, and opens the booking dialog', async () => {
    render(<EventCard event={makeEvent()} onBooked={() => {}} />)

    const book = screen.getByRole('button', { name: /book/i })
    expect(book).toBeEnabled()

    await userEvent.click(book)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('disables Book and shows "Sold out" when no seats are left', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} onBooked={() => {}} />)

    const button = screen.getByRole('button', { name: /sold out/i })
    expect(button).toBeDisabled()
    expect(screen.queryByRole('button', { name: /^book/i })).not.toBeInTheDocument()
  })

  it('disables Book and shows "Event started" for an event in the past', () => {
    render(<EventCard event={makeEvent({ startsAt: yesterday() })} onBooked={() => {}} />)

    expect(screen.getByRole('button', { name: /event started/i })).toBeDisabled()
  })
})
