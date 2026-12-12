import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import type { Booking } from '../api/types'
import { MyBookingsPage } from './MyBookingsPage'

vi.mock('../api/client', () => ({
  api: { myBookings: vi.fn(), cancelBooking: vi.fn() },
  ApiError: class ApiError extends Error {
    status: number
    constructor(status: number, message: string) {
      super(message)
      this.status = status
    }
  },
}))

const mockedApi = vi.mocked(api)

const booking = (overrides: Partial<Booking> & { name: string; startsAt: string }): Booking => {
  const { name, startsAt, ...rest } = overrides
  return {
    id: 1,
    eventId: 1,
    tickets: 2,
    totalPrice: 1000,
    status: 'confirmed',
    bookedAt: '2026-01-01T10:00:00.000Z',
    cancelledAt: null,
    event: { id: 1, code: 'EVT', name, venue: 'Main Hall', category: 'concert', startsAt },
    ...rest,
  }
}

const upcoming = booking({ id: 1, name: 'Future Fest', startsAt: '2099-01-01T18:00:00.000Z' })
const past = booking({ id: 2, name: 'Old Gig', startsAt: '2001-01-01T18:00:00.000Z' })
const cancelled = booking({
  id: 3,
  name: 'Dropped Show',
  startsAt: '2099-02-01T18:00:00.000Z',
  status: 'cancelled',
  cancelledAt: '2026-01-02T10:00:00.000Z',
})

function renderPage() {
  return render(
    <MemoryRouter>
      <MyBookingsPage />
    </MemoryRouter>,
  )
}

afterEach(cleanup)

beforeEach(() => {
  vi.resetAllMocks()
  mockedApi.myBookings.mockResolvedValue([upcoming, past, cancelled])
})

const card = (name: string) => screen.getByText(name).closest('article') as HTMLElement

describe('MyBookingsPage', () => {
  it("renders the user's bookings", async () => {
    renderPage()

    expect(await screen.findByText('Future Fest')).toBeInTheDocument()
    expect(screen.getByText('Old Gig')).toBeInTheDocument()
    expect(screen.getByText('Dropped Show')).toBeInTheDocument()
    expect(within(card('Dropped Show')).getByText(/cancelled/i)).toBeInTheDocument()
    expect(within(card('Old Gig')).getByText('Past')).toBeInTheDocument()
  })

  it('shows Cancel only on bookings that can still be cancelled', async () => {
    renderPage()
    await screen.findByText('Future Fest')

    expect(screen.getAllByRole('button', { name: /cancel booking/i })).toHaveLength(1)
    expect(within(card('Future Fest')).getByRole('button', { name: /cancel booking/i })).toBeInTheDocument()
  })

  it('asks for confirmation, then cancels the booking and refreshes', async () => {
    const user = userEvent.setup()
    mockedApi.cancelBooking.mockResolvedValue({ ...upcoming, status: 'cancelled' })
    renderPage()
    await screen.findByText('Future Fest')

    await user.click(within(card('Future Fest')).getByRole('button', { name: /cancel booking/i }))
    expect(mockedApi.cancelBooking).not.toHaveBeenCalled()

    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /yes, cancel/i }))

    expect(mockedApi.cancelBooking).toHaveBeenCalledWith(1)
    await vi.waitFor(() => expect(mockedApi.myBookings).toHaveBeenCalledTimes(2))
  })

  it('shows an empty state with a link to browse events', async () => {
    mockedApi.myBookings.mockResolvedValue([])
    renderPage()

    expect(await screen.findByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/')
  })
})
