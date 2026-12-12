import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'
import { ConfirmDialog } from './ConfirmDialog'
import { Input } from './Input'

describe('Button', () => {
  it('defaults to type=button and handles clicks', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Go</Button>)
    const btn = screen.getByRole('button', { name: 'Go' })
    expect(btn).toHaveAttribute('type', 'button')
    await userEvent.click(btn)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('applies variant classes from theme tokens', () => {
    render(<Button variant="danger">Delete</Button>)
    expect(screen.getByRole('button')).toHaveClass('bg-danger')
  })
})

describe('Input', () => {
  it('associates label and error message', () => {
    render(<Input label="Email" error="Required" />)
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Required')
  })

  it('has no error state by default', () => {
    render(<Input label="Name" />)
    expect(screen.getByLabelText('Name')).not.toHaveAttribute('aria-invalid')
  })
})

describe('ConfirmDialog', () => {
  const props = {
    title: 'Remove user?',
    message: 'This cannot be undone.',
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
  }

  it('renders nothing when closed', () => {
    render(<ConfirmDialog {...props} open={false} />)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('confirms and cancels', async () => {
    render(<ConfirmDialog {...props} open confirmLabel="Remove" destructive />)
    expect(screen.getByRole('alertdialog', { name: 'Remove user?' })).toHaveAccessibleDescription(
      'This cannot be undone.',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(props.onConfirm).toHaveBeenCalledOnce()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(props.onCancel).toHaveBeenCalledOnce()
  })

  it('cancels on Escape', async () => {
    render(<ConfirmDialog {...props} open />)
    await userEvent.keyboard('{Escape}')
    expect(props.onCancel).toHaveBeenCalledOnce()
  })

  it('disables buttons while busy', () => {
    render(<ConfirmDialog {...props} open busy />)
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  })
})
