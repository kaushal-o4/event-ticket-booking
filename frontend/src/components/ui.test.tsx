import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Modal } from './ui'

afterEach(cleanup)

describe('Modal', () => {
  it('renders an accessible dialog into document.body', () => {
    render(
      <Modal title="Edit event" onClose={() => {}}>
        <p>body</p>
      </Modal>,
    )
    const dialog = screen.getByRole('dialog', { name: 'Edit event' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
  })

  it('closes when Escape is pressed', async () => {
    const onClose = vi.fn()
    render(
      <Modal title="Edit event" onClose={onClose}>
        <p>body</p>
      </Modal>,
    )
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes when the backdrop is clicked but not when the dialog is clicked', async () => {
    const onClose = vi.fn()
    render(
      <Modal title="Edit event" onClose={onClose}>
        <p>body</p>
      </Modal>,
    )
    await userEvent.click(screen.getByText('body'))
    expect(onClose).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('dialog').parentElement!)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
