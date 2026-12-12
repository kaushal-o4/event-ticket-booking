import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EventItem } from '../api/types'
import { EventForm } from './EventForm'

afterEach(cleanup)

const FUTURE_LOCAL = '2030-06-15T19:30'

function setup(initial?: EventItem) {
  const onSubmit = vi.fn().mockResolvedValue(undefined)
  const user = userEvent.setup()
  render(<EventForm initial={initial} onSubmit={onSubmit} submitLabel="Save event" />)
  return { onSubmit, user }
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/code/i), 'rock-2030')
  await user.type(screen.getByLabelText(/^name/i), 'Rock Night')
  await user.type(screen.getByLabelText(/venue/i), 'Arena')
  await user.selectOptions(screen.getByLabelText(/category/i), 'concert')
  await user.type(screen.getByLabelText(/description/i), 'Loud.')
  fireEvent.change(screen.getByLabelText(/date/i), { target: { value: FUTURE_LOCAL } })
  await user.type(screen.getByLabelText(/price/i), '499.5')
  await user.type(screen.getByLabelText(/seats/i), '120')
}

describe('EventForm', () => {
  it('shows validation errors and does not submit an empty form', async () => {
    const { onSubmit, user } = setup()

    await user.click(screen.getByRole('button', { name: 'Save event' }))

    expect(screen.getByText('Code is required')).toBeInTheDocument()
    expect(screen.getByText('Name is required')).toBeInTheDocument()
    expect(screen.getByText('Venue is required')).toBeInTheDocument()
    expect(screen.getByText('Date and time are required')).toBeInTheDocument()
    expect(screen.getByText('Price is required')).toBeInTheDocument()
    expect(screen.getByText('Seats are required')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects a negative price, fractional seats and a past date', async () => {
    const { onSubmit, user } = setup()
    await fillValidForm(user)
    await user.clear(screen.getByLabelText(/price/i))
    await user.type(screen.getByLabelText(/price/i), '-1')
    await user.clear(screen.getByLabelText(/seats/i))
    await user.type(screen.getByLabelText(/seats/i), '2.5')
    fireEvent.change(screen.getByLabelText(/date/i), { target: { value: '2001-01-01T10:00' } })

    await user.click(screen.getByRole('button', { name: 'Save event' }))

    expect(screen.getByText('Price must be 0 or more')).toBeInTheDocument()
    expect(screen.getByText('Seats must be a whole number of 0 or more')).toBeInTheDocument()
    expect(screen.getByText('Date must be in the future')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits correctly typed values: numbers as numbers and startsAt as ISO', async () => {
    const { onSubmit, user } = setup()
    await fillValidForm(user)

    await user.click(screen.getByRole('button', { name: 'Save event' }))

    expect(onSubmit).toHaveBeenCalledWith({
      code: 'ROCK-2030',
      name: 'Rock Night',
      venue: 'Arena',
      category: 'concert',
      description: 'Loud.',
      startsAt: new Date(FUTURE_LOCAL).toISOString(),
      price: 499.5,
      seatsAvailable: 120,
    })
  })

  it('shows the server error when submitting fails', async () => {
    const { onSubmit, user } = setup()
    onSubmit.mockRejectedValueOnce(new Error('An event with code ROCK-2030 already exists'))
    await fillValidForm(user)

    await user.click(screen.getByRole('button', { name: 'Save event' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('An event with code ROCK-2030 already exists')
  })

  it('prefills every field when editing an event (date in local time)', () => {
    const startsAt = new Date(FUTURE_LOCAL).toISOString()
    setup({
      id: 7,
      code: 'JAZZ-1',
      name: 'Jazz Evening',
      venue: 'Blue Hall',
      category: 'theatre',
      description: 'Smooth.',
      startsAt,
      price: 250,
      seatsAvailable: 40,
    })

    expect(screen.getByLabelText(/code/i)).toHaveValue('JAZZ-1')
    expect(screen.getByLabelText(/^name/i)).toHaveValue('Jazz Evening')
    expect(screen.getByLabelText(/venue/i)).toHaveValue('Blue Hall')
    expect(screen.getByLabelText(/category/i)).toHaveValue('theatre')
    expect(screen.getByLabelText(/description/i)).toHaveValue('Smooth.')
    expect(screen.getByLabelText(/date/i)).toHaveValue(FUTURE_LOCAL)
    expect(screen.getByLabelText(/price/i)).toHaveValue(250)
    expect(screen.getByLabelText(/seats/i)).toHaveValue(40)
  })
})
