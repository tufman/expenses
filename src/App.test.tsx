import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { EMPTY_DATA, STORAGE_KEY } from './data'
import type { StudyFund } from './types'

vi.mock('./components/DashboardCharts', () => ({
  default: () => null,
}))

const staleStudyFund: StudyFund = {
  id: 'study-fund-1',
  name: 'קרן בדיקה',
  fundNumber: '000123',
  managingBody: 'גוף מנהל',
  accountHolder: 'בעל החשבון',
  balanceAgorot: 123_450,
  managementFeeBasisPoints: 35,
  eligibilityDate: '2030-06-01',
  updatedAt: '2025-01-01',
}

describe('app user flows', () => {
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

  it('creates, edits, and deletes a study fund', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'מוצרים פנסיוניים' }))
    await user.click(screen.getByRole('button', { name: 'הוספת קרן השתלמות' }))

    const dialog = screen.getByRole('dialog', { name: 'הוספת קרן השתלמות' })
    await user.type(within(dialog).getByLabelText(/^שם הקרן/), 'קרן בדיקה')
    await user.type(within(dialog).getByLabelText(/^מספר הקרן/), '000123')
    await user.type(within(dialog).getByLabelText(/^הגוף המנהל/), 'גוף מנהל')
    await user.type(within(dialog).getByLabelText(/^שם בעל החשבון/), 'בעל החשבון')
    await user.type(within(dialog).getByLabelText(/^סכום/), '123.45')
    await user.type(within(dialog).getByLabelText(/^דמי ניהול מההפקדה/), '0.35')
    fireEvent.change(within(dialog).getByLabelText(/^מועד זכאות/), {
      target: { value: '2030-06-01' },
    })
    await user.click(within(dialog).getByRole('button', { name: 'שמירת קרן' }))

    expect(screen.getByRole('row', { name: /קרן בדיקה/ })).toBeInTheDocument()
    const createdData = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    expect(createdData.studyFunds[0]).toMatchObject({
      fundNumber: '000123',
      balanceAgorot: 12_345,
      managementFeeBasisPoints: 35,
      eligibilityDate: '2030-06-01',
      updatedAt: '2026-05-15',
    })
    expect(createdData.activeStudyFundId).toBe(createdData.studyFunds[0].id)
    expect(screen.getByText('פעילה')).toBeInTheDocument()
    expect(screen.getByText('000123')).toHaveClass('study-fund-number-value', 'is-active')

    await user.click(screen.getByRole('button', { name: 'עריכת קרן קרן בדיקה' }))
    const editDialog = screen.getByRole('dialog', { name: 'עריכת קרן השתלמות' })
    await user.clear(within(editDialog).getByLabelText(/^סכום/))
    await user.type(within(editDialog).getByLabelText(/^סכום/), '999.99')
    await user.click(within(editDialog).getByRole('button', { name: 'שמירת קרן' }))
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').studyFunds[0]).toMatchObject({
      balanceAgorot: 99_999,
      updatedAt: '2026-05-15',
    })

    await user.click(screen.getByRole('button', { name: 'מחיקת קרן קרן בדיקה' }))
    const confirmation = screen.getByRole('alertdialog', { name: 'מחיקת קרן השתלמות' })
    await user.click(within(confirmation).getByRole('button', { name: 'מחיקת הקרן' }))
    expect(screen.queryByRole('row', { name: /קרן בדיקה/ })).not.toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').studyFunds).toEqual([])
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').activeStudyFundId).toBeNull()
  })

  it('switches the active fund from the edit form and requires a replacement on deletion', async () => {
    const user = userEvent.setup()
    const secondFund: StudyFund = {
      ...staleStudyFund,
      id: 'study-fund-2',
      name: 'קרן שנייה',
      fundNumber: '000456',
    }
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...EMPTY_DATA,
        studyFunds: [staleStudyFund, secondFund],
        activeStudyFundId: staleStudyFund.id,
      }),
    )
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'מוצרים פנסיוניים' }))
    expect(screen.getByText('000123')).toHaveClass('is-active')
    await user.click(screen.getByRole('button', { name: 'עריכת קרן קרן שנייה' }))
    const editDialog = screen.getByRole('dialog', { name: 'עריכת קרן השתלמות' })
    await user.click(within(editDialog).getByRole('checkbox', { name: /סימון כקרן הפעילה/ }))
    await user.click(within(editDialog).getByRole('button', { name: 'שמירת קרן' }))
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').activeStudyFundId).toBe(secondFund.id)

    await user.click(screen.getByRole('button', { name: 'מחיקת קרן קרן שנייה' }))
    const confirmation = screen.getByRole('alertdialog', { name: 'מחיקת קרן השתלמות' })
    const deleteButton = within(confirmation).getByRole('button', { name: 'מחיקת הקרן' })
    expect(deleteButton).toBeDisabled()
    await user.selectOptions(
      within(confirmation).getByLabelText(/הקרן שתסומן כפעילה/),
      staleStudyFund.id,
    )
    await user.click(deleteButton)

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').activeStudyFundId).toBe(staleStudyFund.id)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').studyFunds).toEqual([staleStudyFund])
  })

  it('marks a stale study fund as updated today', async () => {
    const user = userEvent.setup()
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...EMPTY_DATA,
        studyFunds: [staleStudyFund],
        activeStudyFundId: staleStudyFund.id,
      }),
    )
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'מוצרים פנסיוניים' }))
    expect(screen.getByText('לא עודכן במשך יותר מ-180 ימים')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'סימון קרן קרן בדיקה כעודכנה היום' }))

    expect(screen.getByText('עודכן במהלך 90 הימים האחרונים')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').studyFunds[0].updatedAt).toBe(
      '2026-05-15',
    )
  })

  it('rejects invalid study fund amounts and management fees', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'מוצרים פנסיוניים' }))
    await user.click(screen.getByRole('button', { name: 'הוספת קרן השתלמות' }))
    const dialog = screen.getByRole('dialog', { name: 'הוספת קרן השתלמות' })
    await user.type(within(dialog).getByLabelText(/^שם הקרן/), 'קרן בדיקה')
    await user.type(within(dialog).getByLabelText(/^מספר הקרן/), '123')
    await user.type(within(dialog).getByLabelText(/^הגוף המנהל/), 'גוף מנהל')
    await user.type(within(dialog).getByLabelText(/^שם בעל החשבון/), 'בעל החשבון')
    await user.type(within(dialog).getByLabelText(/^סכום/), '-1')
    await user.type(within(dialog).getByLabelText(/^דמי ניהול מההפקדה/), '0.35')
    fireEvent.change(within(dialog).getByLabelText(/^מועד זכאות/), {
      target: { value: '2030-06-01' },
    })
    await user.click(within(dialog).getByRole('button', { name: 'שמירת קרן' }))

    expect(within(dialog).getByRole('alert')).toHaveTextContent('יש להזין סכום תקין')
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()

    await user.clear(within(dialog).getByLabelText(/^סכום/))
    await user.type(within(dialog).getByLabelText(/^סכום/), '100')
    await user.clear(within(dialog).getByLabelText(/^דמי ניהול מההפקדה/))
    await user.type(within(dialog).getByLabelText(/^דמי ניהול מההפקדה/), '100.01')
    await user.click(within(dialog).getByRole('button', { name: 'שמירת קרן' }))

    expect(within(dialog).getByRole('alert')).toHaveTextContent('דמי הניהול צריכים להיות בין 0% ל־100%')
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
