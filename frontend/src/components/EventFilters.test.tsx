import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EventFilters } from './EventFilters'

afterEach(cleanup)

describe('EventFilters', () => {
  it('submits only the filled-in filters, with dates as local start/end of day in ISO', async () => {
    const onSearch = vi.fn()
    render(<EventFilters onSearch={onSearch} />)

    await userEvent.type(screen.getByLabelText(/name/i), 'rock')
    await userEvent.selectOptions(screen.getByLabelText(/category/i), 'concert')
    await userEvent.type(screen.getByLabelText(/^from/i), '2030-01-05')
    await userEvent.type(screen.getByLabelText(/^to/i), '2030-01-06')
    await userEvent.type(screen.getByLabelText(/max price/i), '2000')
    await userEvent.click(screen.getByRole('button', { name: /search/i }))

    expect(onSearch).toHaveBeenCalledWith({
      name: 'rock',
      category: 'concert',
      from: new Date(2030, 0, 5, 0, 0, 0, 0).toISOString(),
      to: new Date(2030, 0, 6, 23, 59, 59, 999).toISOString(),
      maxPrice: '2000',
    })
  })

  it('clears every field and searches with no filters on reset', async () => {
    const onSearch = vi.fn()
    render(<EventFilters onSearch={onSearch} />)

    const name = screen.getByLabelText(/name/i) as HTMLInputElement
    await userEvent.type(name, 'jazz')
    await userEvent.click(screen.getByRole('button', { name: /reset/i }))

    expect(name.value).toBe('')
    expect(onSearch).toHaveBeenLastCalledWith({})
  })
})
