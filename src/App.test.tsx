import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

vi.mock('./components/DashboardCharts', () => ({
  default: () => null,
}))

describe('recurring transaction creation', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 4, 15, 12))
  })

  afterEach(() => {
    cleanup()
    localStorage.clear()
    vi.useRealTimers()
  })

  it('shows an expense from its start month onward, but not in an earlier month', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'תנועה חדשה' }))

    const dialog = screen.getByRole('dialog', { name: 'תנועה חדשה' })
    await user.type(within(dialog).getByLabelText(/^סכום/), '125.50')
    await user.type(within(dialog).getByLabelText('תיאור'), 'בדיקת סדרה')
    expect(
      within(dialog).getByRole('checkbox', { name: /תנועה חוזרת מדי חודש/ }),
    ).toBeChecked()
    await user.click(within(dialog).getByRole('button', { name: 'הוספת תנועה' }))

    expect(screen.getByText(/1 תנועות בחודש/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'החודש הקודם' }))
    expect(screen.getByText(/0 תנועות בחודש/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'החודש הבא' }))
    expect(screen.getByText(/1 תנועות בחודש/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'החודש הבא' }))
    expect(screen.getByText(/1 תנועות בחודש/)).toBeInTheDocument()
  })

  it('shows recurring income from its start month onward, but not in an earlier month', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'תנועה חדשה' }))

    const dialog = screen.getByRole('dialog', { name: 'תנועה חדשה' })
    await user.click(within(dialog).getByRole('button', { name: 'הכנסה' }))
    await user.type(within(dialog).getByLabelText(/^סכום/), '12500')
    await user.type(within(dialog).getByLabelText('תיאור'), 'משכורת')
    expect(
      within(dialog).getByRole('checkbox', { name: /תנועה חוזרת מדי חודש/ }),
    ).toBeChecked()
    await user.click(within(dialog).getByRole('button', { name: 'הוספת תנועה' }))

    expect(screen.getByText(/1 תנועות בחודש/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /הכנסות.*1 תנועות/ }))
    expect(screen.getByRole('row', { name: /משכורת/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'החודש הקודם' }))
    expect(screen.getByText(/0 תנועות בחודש/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'החודש הבא' }))
    expect(screen.getByText(/1 תנועות בחודש/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'החודש הבא' }))
    expect(screen.getByText(/1 תנועות בחודש/)).toBeInTheDocument()
  })
})
