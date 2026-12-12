import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, ApiError } from '../api/client'
import type { Booking, EventItem } from '../api/types'
import { formatPrice } from '../lib/eventRules'
import { BookingDialog } from './BookingDialog'

const event: EventItem = {
  id: 7,
  code: 'EVT-JAZZ-07',
  name: 'Jazz Evening',
  venue: 'Blue Room',
  category: 'concert',
  description: '',
  startsAt: new Date(Date.now() + 86_400_000).toISOString(),
  price: 500,
  seatsAvailable: 3,
}

function setup() {
  const onBooked = vi.fn()
  const onClose = vi.fn()
  render(<BookingDialog event={event} onBooked={onBooked} onClose={onClose} />)
  return {
    onBooked,
    onClose,
    increase: screen.getByRole('button', { name: /increase tickets/i }),
    decrease: screen.getByRole('button', { name: /decrease tickets/i }),
    quantity: screen.getByLabelText(/tickets/i, { selector: 'input' }) as HTMLInputElement,
    total: () => screen.getByTestId('booking-total'),
  }
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('BookingDialog', () => {
  it('starts at one ticket and updates the total when tickets increase', async () => {
    const { increase, quantity, total } = setup()
    expect(quantity.value).toBe('1')
    expect(total()).toHaveTextContent(formatPrice(500))

    await userEvent.click(increase)

    expect(quantity.value).toBe('2')
    expect(total()).toHaveTextContent(formatPrice(1000))
  })

  it('cannot go above seatsAvailable or below 1', async () => {
    const { increase, decrease, quantity } = setup()
    expect(decrease).toBeDisabled()

    await userEvent.click(increase)
    await userEvent.click(increase)
    expect(quantity.value).toBe('3')
    expect(increase).toBeDisabled()

    await userEvent.clear(quantity)
    await userEvent.type(quantity, '99')
    expect(quantity.value).toBe('3')
  })

  it('books the chosen number of tickets and reports the booking', async () => {
    const booking = { id: 1, eventId: 7, tickets: 2, totalPrice: 1000 } as Booking
    const book = vi.spyOn(api, 'book').mockResolvedValue(booking)
    const { increase, onBooked } = setup()

    await userEvent.click(increase)
    await userEvent.click(screen.getByRole('button', { name: /confirm/i }))

    expect(book).toHaveBeenCalledWith(7, 2)
    await waitFor(() => expect(onBooked).toHaveBeenCalledWith(booking))
  })

  it('shows the API error when booking fails', async () => {
    vi.spyOn(api, 'book').mockRejectedValue(new ApiError(409, 'Not enough seats available'))
    const { onBooked } = setup()

    await userEvent.click(screen.getByRole('button', { name: /confirm/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Not enough seats available')
    expect(onBooked).not.toHaveBeenCalled()
  })
})
