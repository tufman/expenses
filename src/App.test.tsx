import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { EMPTY_DATA, formatDate, formatMoney, STORAGE_KEY } from './data'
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
  isActive: true,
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

  it('hides product tables by default while keeping total summaries visible', async () => {
    const user = userEvent.setup()
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...EMPTY_DATA,
        studyFunds: [staleStudyFund],
        pensionFunds: [{
          id: 'pension-fund-hidden',
          name: 'קרן פנסיה',
          fundNumber: '000654',
          managingBody: 'גוף מנהל',
          accountHolder: 'בעל החשבון',
          balanceAgorot: 100_000,
          managementFeeDepositBasisPoints: 25,
          managementFeeSavingsBasisPoints: 15,
          determiningSalaryAgorot: 1_000_000,
          employeeBenefitsAgorot: 60_000,
          employerBenefitsAgorot: 50_000,
          severancePayAgorot: 15_000,
          updatedAt: '2026-05-01',
        }],
        providentFunds: [{
          id: 'provident-fund-hidden',
          name: 'קופת גמל',
          fundNumber: '000111',
          managingBody: 'גוף מנהל',
          accountHolder: 'בעל החשבון',
          balanceAgorot: 200_000,
          managementFeeBasisPoints: null,
          eligibilityDate: null,
          updatedAt: '2026-05-01',
          notes: '',
        }],
        investmentProvidentFunds: [{
          id: 'investment-provident-hidden',
          name: 'קופת גמל להשקעה',
          fundNumber: '000222',
          managingBody: 'גוף מנהל',
          accountHolder: 'בעל החשבון',
          balanceAgorot: 300_000,
          monthlyDepositAgorot: 10_000,
          managementFeeBasisPoints: null,
          updatedAt: '2026-05-01',
        }],
        childSavingsAccounts: [{
          id: 'child-savings-hidden',
          accountHolder: 'בעל החשבון',
          fundNumber: '000333',
          managingBody: 'גוף מנהל',
          balanceAgorot: 400_000,
          notes: '',
        }],
      }),
    )
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'מוצרים פנסיוניים' }))

    const tableNames = [
      'קרנות פנסיה',
      'קרנות השתלמות',
      'קופות גמל',
      'קופות גמל להשקעה',
      'חיסכון לכל ילד',
    ]
    for (const name of tableNames) {
      expect(screen.queryByRole('table', { name })).not.toBeInTheDocument()
    }
    expect(screen.getByRole('region', { name: 'סך יתרת הקרנות' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'סך יתרת קרנות הפנסיה' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'סך יתרת קופות הגמל' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'סיכום קופות גמל להשקעה' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'סך יתרת חיסכון לכל ילד' })).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /התפלגות היתרה/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'הצגת פרטים' }))
    for (const name of tableNames) {
      expect(screen.getByRole('table', { name })).toBeInTheDocument()
    }
    expect(screen.getByRole('img', { name: /התפלגות היתרה/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'הסתרת פרטים' }))
    for (const name of tableNames) {
      expect(screen.queryByRole('table', { name })).not.toBeInTheDocument()
    }
    expect(screen.getByRole('region', { name: 'סך יתרת הקרנות' })).toBeInTheDocument()
  })

  it('creates, edits, and deletes a study fund', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'מוצרים פנסיוניים' }))
    await user.click(screen.getByRole('button', { name: 'הוספת מוצר פנסיוני' }))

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
    await user.click(within(dialog).getByRole('button', { name: 'שמירת קרן השתלמות' }))

    await user.click(screen.getByRole('button', { name: 'הצגת פרטים' }))
    await user.click(screen.getByRole('button', { name: 'הרחבת כל הקרנות' }))
    expect(screen.getByRole('row', { name: /קרן בדיקה/ })).toBeInTheDocument()
    const createdData = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    expect(createdData.studyFunds[0]).toMatchObject({
      fundNumber: '000123',
      balanceAgorot: 12_345,
      managementFeeBasisPoints: 35,
      eligibilityDate: '2030-06-01',
      updatedAt: '2026-05-15',
    })
    expect(createdData.studyFunds[0].isActive).toBe(true)
    expect(screen.getByText('פעילה')).toBeInTheDocument()
    expect(screen.getByText('000123')).toHaveClass('study-fund-number-value', 'is-active')

    await user.click(screen.getByRole('button', { name: 'עריכת קרן קרן בדיקה' }))
    const editDialog = screen.getByRole('dialog', { name: 'עריכת קרן השתלמות' })
    await user.clear(within(editDialog).getByLabelText(/^סכום/))
    await user.type(within(editDialog).getByLabelText(/^סכום/), '999.99')
    await user.click(within(editDialog).getByRole('button', { name: 'שמירת קרן השתלמות' }))
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').studyFunds[0]).toMatchObject({
      balanceAgorot: 99_999,
      updatedAt: '2026-05-15',
    })

    await user.click(screen.getByRole('button', { name: 'מחיקת קרן קרן בדיקה' }))
    const confirmation = screen.getByRole('alertdialog', { name: 'מחיקת קרן השתלמות' })
    await user.click(within(confirmation).getByRole('button', { name: 'מחיקת קרן השתלמות' }))
    expect(screen.queryByRole('row', { name: /קרן בדיקה/ })).not.toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').studyFunds).toEqual([])
  })

  it('adds a provident fund from the shared product form with optional details', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'מוצרים פנסיוניים' }))
    await user.click(screen.getByRole('button', { name: 'הוספת מוצר פנסיוני' }))
    const dialog = screen.getByRole('dialog', { name: 'הוספת קרן השתלמות' })
    await user.selectOptions(within(dialog).getByLabelText('סוג מוצר'), 'providentFund')

    await user.type(within(dialog).getByLabelText(/^שם הקופה/), 'קופת בדיקה')
    await user.type(within(dialog).getByLabelText(/^מספר הקופה/), '000789')
    await user.type(within(dialog).getByLabelText(/^הגוף המנהל/), 'גוף מנהל')
    await user.type(within(dialog).getByLabelText(/^שם בעל החשבון/), 'בעל החשבון')
    await user.type(within(dialog).getByLabelText(/^סכום/), '2345.67')
    await user.type(within(dialog).getByLabelText('טקסט חופשי'), 'הערה לקופה')
    await user.click(within(dialog).getByRole('button', { name: 'שמירת קופת גמל' }))

    await user.click(screen.getByRole('button', { name: 'הצגת פרטים' }))
    const ownerGroup = screen.getByRole('button', { name: /בעל החשבון.*קופה אחת/ })
    expect(ownerGroup).toHaveAttribute('aria-expanded', 'false')
    await user.click(screen.getByRole('button', { name: 'הרחבת כל קופות הגמל' }))
    expect(ownerGroup).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('row', { name: /קופת בדיקה/ })).toBeInTheDocument()
    const savedFund = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').providentFunds[0]
    expect(savedFund).toMatchObject({
      fundNumber: '000789',
      balanceAgorot: 234_567,
      managementFeeBasisPoints: null,
      eligibilityDate: null,
      updatedAt: '2026-05-15',
      notes: 'הערה לקופה',
    })
    const balanceSummary = screen.getByRole('region', { name: 'סך יתרת קופות הגמל' })
    expect(within(balanceSummary).getByText(/2,345\.67/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'כיווץ כל קופות הגמל' }))
    expect(screen.queryByRole('row', { name: /קופת בדיקה/ })).not.toBeInTheDocument()
    await user.click(ownerGroup)
    expect(screen.getByRole('row', { name: /קופת בדיקה/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'עריכת קופת גמל קופת בדיקה' }))
    const editDialog = screen.getByRole('dialog', { name: 'עריכת קופת גמל' })
    await user.clear(within(editDialog).getByLabelText(/^סכום/))
    await user.type(within(editDialog).getByLabelText(/^סכום/), '3000')
    await user.clear(within(editDialog).getByLabelText('טקסט חופשי'))
    await user.type(within(editDialog).getByLabelText('טקסט חופשי'), 'הערה מעודכנת')
    await user.click(within(editDialog).getByRole('button', { name: 'שמירת קופת גמל' }))
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').providentFunds[0]).toMatchObject({
      balanceAgorot: 300_000,
      managementFeeBasisPoints: null,
      eligibilityDate: null,
      notes: 'הערה מעודכנת',
    })

    await user.click(screen.getByRole('button', { name: 'מחיקת קופת גמל קופת בדיקה' }))
    const confirmation = screen.getByRole('alertdialog', { name: 'מחיקת קופת גמל' })
    await user.click(within(confirmation).getByRole('button', { name: 'מחיקת קופת גמל' }))
    expect(screen.queryByRole('row', { name: /קופת בדיקה/ })).not.toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').providentFunds).toEqual([])
  })

  it('creates, edits, and deletes a pension fund and shows its total', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'מוצרים פנסיוניים' }))
    await user.click(screen.getByRole('button', { name: 'הוספת מוצר פנסיוני' }))
    const createDialog = screen.getByRole('dialog', { name: 'הוספת קרן השתלמות' })
    await user.selectOptions(within(createDialog).getByLabelText('סוג מוצר'), 'pensionFund')
    const dialog = screen.getByRole('dialog', { name: 'הוספת קרן פנסיה' })
    await user.type(within(dialog).getByLabelText(/^שם הקרן/), 'קרן פנסיה בדיקה')
    await user.type(within(dialog).getByLabelText(/^מספר הקרן/), '000654')
    await user.type(within(dialog).getByLabelText(/^הגוף המנהל/), 'גוף מנהל')
    await user.type(within(dialog).getByLabelText(/^שם בעל החשבון/), 'בעל החשבון')
    await user.type(within(dialog).getByLabelText(/^סכום \(₪\)/), '1234.56')
    await user.type(within(dialog).getByLabelText(/^דמי ניהול מהפקדה/), '0.25')
    await user.type(within(dialog).getByLabelText(/^דמי ניהול מחיסכון/), '0.15')
    await user.type(within(dialog).getByLabelText(/^סכום משכורת קובעת/), '10000')
    await user.type(within(dialog).getByLabelText(/^תגמולי עובד/), '600')
    await user.type(within(dialog).getByLabelText(/^תגמולי מעסיק/), '500')
    await user.type(within(dialog).getByLabelText(/^פיצויים/), '150')
    expect(within(dialog).queryByLabelText(/^% הפקדות עובד/)).not.toBeInTheDocument()
    expect(within(dialog).queryByLabelText(/^% הפקדות מעביד/)).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'שמירת קרן פנסיה' }))

    const summary = screen.getByRole('region', { name: 'סך יתרת קרנות הפנסיה' })
    expect(within(summary).getByText(/1,234\.56/)).toBeInTheDocument()
    const savedFund = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').pensionFunds[0]
    expect(savedFund).toMatchObject({
      fundNumber: '000654',
      balanceAgorot: 123_456,
      managementFeeDepositBasisPoints: 25,
      managementFeeSavingsBasisPoints: 15,
      determiningSalaryAgorot: 1_000_000,
      employeeBenefitsAgorot: 60_000,
      employerBenefitsAgorot: 50_000,
      severancePayAgorot: 15_000,
      updatedAt: '2026-05-15',
    })
    expect(savedFund).not.toHaveProperty('employeeContributionBasisPoints')
    expect(savedFund).not.toHaveProperty('employerContributionBasisPoints')
    expect(savedFund).not.toHaveProperty('employeeContributionAgorot')
    expect(savedFund).not.toHaveProperty('employerContributionAgorot')

    await user.click(screen.getByRole('button', { name: 'הצגת פרטים' }))
    await user.click(screen.getByRole('button', { name: 'הרחבת כל קרנות הפנסיה' }))
    const row = screen.getByRole('row', { name: /קרן פנסיה בדיקה/ })
    expect(within(row).getByText('0.25%')).toBeInTheDocument()
    expect(within(row).getByText('0.15%')).toBeInTheDocument()
    expect(within(row).getByText('6.00%')).toBeInTheDocument()
    expect(within(row).getByText('6.50%')).toBeInTheDocument()
    expect(within(row).getByRole('button', { name: 'עריכת קרן פנסיה קרן פנסיה בדיקה' }))
      .toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'עריכת קרן פנסיה קרן פנסיה בדיקה' }))
    const editDialog = screen.getByRole('dialog', { name: 'עריכת קרן פנסיה' })
    await user.clear(within(editDialog).getByLabelText(/^סכום משכורת קובעת/))
    await user.type(within(editDialog).getByLabelText(/^סכום משכורת קובעת/), '11000')
    await user.click(within(editDialog).getByRole('button', { name: 'שמירת קרן פנסיה' }))
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').pensionFunds[0])
      .toMatchObject({ determiningSalaryAgorot: 1_100_000 })
    expect(within(row).getByText('5.45%')).toBeInTheDocument()
    expect(within(row).getByText('5.91%')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'עריכת קרן פנסיה קרן פנסיה בדיקה' }))
    const zeroSalaryDialog = screen.getByRole('dialog', { name: 'עריכת קרן פנסיה' })
    await user.clear(within(zeroSalaryDialog).getByLabelText(/^סכום משכורת קובעת/))
    await user.type(within(zeroSalaryDialog).getByLabelText(/^סכום משכורת קובעת/), '0')
    await user.click(within(zeroSalaryDialog).getByRole('button', { name: 'שמירת קרן פנסיה' }))
    expect(within(row).getAllByText('—')).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'מחיקת קרן פנסיה קרן פנסיה בדיקה' }))
    const confirmation = screen.getByRole('alertdialog', { name: 'מחיקת קרן פנסיה' })
    await user.click(within(confirmation).getByRole('button', { name: 'מחיקת קרן פנסיה' }))
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').pensionFunds).toEqual([])
  })

  it('creates, edits, and deletes an investment provident fund with an optional monthly deposit', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'מוצרים פנסיוניים' }))
    await user.click(screen.getByRole('button', { name: 'הוספת מוצר פנסיוני' }))
    const dialog = screen.getByRole('dialog', { name: 'הוספת קרן השתלמות' })
    await user.selectOptions(
      within(dialog).getByLabelText('סוג מוצר'),
      'investmentProvidentFund',
    )
    await user.type(within(dialog).getByLabelText(/^שם הקופה/), 'קופת השקעה בדיקה')
    await user.type(within(dialog).getByLabelText(/^מספר הקופה/), '000456')
    await user.type(within(dialog).getByLabelText(/^הגוף המנהל/), 'גוף מנהל')
    await user.type(within(dialog).getByLabelText(/^שם בעל החשבון/), 'בעל החשבון')
    await user.type(within(dialog).getByLabelText(/^סכום/), '3456.78')
    await user.click(
      within(dialog).getByRole('button', { name: 'שמירת קופת גמל להשקעה' }),
    )

    await user.click(screen.getByRole('button', { name: 'הצגת פרטים' }))
    await user.click(
      screen.getByRole('button', { name: 'הרחבת כל קופות הגמל להשקעה' }),
    )
    const row = screen.getByRole('row', { name: /קופת השקעה בדיקה/ })
    expect(within(row).getByText('אין הפקדה חודשית קבועה')).toBeInTheDocument()
    expect(within(row).getByRole('button', { name: 'עריכת קופת גמל להשקעה קופת השקעה בדיקה' }))
      .toBeInTheDocument()
    const summary = screen.getByRole('region', { name: 'סיכום קופות גמל להשקעה' })
    expect(within(summary).getByText(/3,456\.78/)).toBeInTheDocument()
    expect(within(summary).getByText('סכום להשקעה')).toBeInTheDocument()
    const savedFund = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? '{}',
    ).investmentProvidentFunds[0]
    expect(savedFund).toMatchObject({
      fundNumber: '000456',
      balanceAgorot: 345_678,
      monthlyDepositAgorot: null,
      managementFeeBasisPoints: null,
      updatedAt: '2026-05-15',
    })

    await user.click(
      screen.getByRole('button', { name: 'עריכת קופת גמל להשקעה קופת השקעה בדיקה' }),
    )
    const editDialog = screen.getByRole('dialog', { name: 'עריכת קופת גמל להשקעה' })
    await user.type(within(editDialog).getByLabelText(/^הפקדה חודשית/), '500')
    await user.click(
      within(editDialog).getByRole('button', { name: 'שמירת קופת גמל להשקעה' }),
    )
    expect(
      JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').investmentProvidentFunds[0],
    ).toMatchObject({ monthlyDepositAgorot: 50_000 })
    expect(within(summary).getByText(/500/)).toBeInTheDocument()
    expect(
      within(screen.getByRole('row', { name: /קופת השקעה בדיקה/ })).getByText(/500/),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'מחיקת קופת גמל להשקעה קופת השקעה בדיקה' }),
    )
    const confirmation = screen.getByRole('alertdialog', {
      name: 'מחיקת קופת גמל להשקעה',
    })
    await user.click(
      within(confirmation).getByRole('button', { name: 'מחיקת קופת גמל להשקעה' }),
    )
    expect(
      JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').investmentProvidentFunds,
    ).toEqual([])
  })

  it('creates, edits, and deletes a child-savings account with notes', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'מוצרים פנסיוניים' }))
    await user.click(screen.getByRole('button', { name: 'הוספת מוצר פנסיוני' }))
    const dialog = screen.getByRole('dialog', { name: 'הוספת קרן השתלמות' })
    await user.selectOptions(within(dialog).getByLabelText('סוג מוצר'), 'childSavings')
    await user.type(within(dialog).getByLabelText(/^מספר קופה\/עמית/), '000321')
    await user.type(within(dialog).getByLabelText(/^שם בעל החשבון/), 'בעל החשבון')
    await user.type(within(dialog).getByLabelText(/^הגוף המנהל/), 'גוף מנהל')
    await user.type(within(dialog).getByLabelText(/^סכום/), '1234.56')
    await user.type(within(dialog).getByLabelText('טקסט חופשי'), 'חיסכון עבור הילד')
    await user.click(
      within(dialog).getByRole('button', { name: 'שמירת חיסכון לכל ילד' }),
    )

    await user.click(screen.getByRole('button', { name: 'הצגת פרטים' }))
    await user.click(
      screen.getByRole('button', { name: 'הרחבת כל חשבונות החיסכון' }),
    )
    const row = screen.getByRole('row', { name: /000321/ })
    expect(within(row).getByText('חיסכון עבור הילד')).toBeInTheDocument()
    expect(within(row).getByText('גוף מנהל')).toBeInTheDocument()
    const balanceSummary = screen.getByRole('region', {
      name: 'סך יתרת חיסכון לכל ילד',
    })
    expect(within(balanceSummary).getByText(/1,234\.56/)).toBeInTheDocument()
    expect(
      within(row).getByRole('button', { name: 'עריכת חיסכון לכל ילד 000321' }),
    ).toBeInTheDocument()
    expect(
      JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').childSavingsAccounts[0],
    ).toMatchObject({
      fundNumber: '000321',
      managingBody: 'גוף מנהל',
      balanceAgorot: 123_456,
      notes: 'חיסכון עבור הילד',
    })

    await user.click(
      screen.getByRole('button', { name: 'עריכת חיסכון לכל ילד 000321' }),
    )
    const editDialog = screen.getByRole('dialog', { name: 'עריכת חיסכון לכל ילד' })
    await user.clear(within(editDialog).getByLabelText(/^הגוף המנהל/))
    await user.type(within(editDialog).getByLabelText(/^הגוף המנהל/), 'גוף מנהל מעודכן')
    await user.clear(within(editDialog).getByLabelText('טקסט חופשי'))
    await user.type(within(editDialog).getByLabelText('טקסט חופשי'), 'עודכן')
    await user.click(
      within(editDialog).getByRole('button', { name: 'שמירת חיסכון לכל ילד' }),
    )
    expect(
      JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').childSavingsAccounts[0],
    ).toMatchObject({ managingBody: 'גוף מנהל מעודכן', notes: 'עודכן' })

    await user.click(
      screen.getByRole('button', { name: 'מחיקת חיסכון לכל ילד 000321' }),
    )
    const confirmation = screen.getByRole('alertdialog', {
      name: 'מחיקת חיסכון לכל ילד',
    })
    await user.click(
      within(confirmation).getByRole('button', { name: 'מחיקת חיסכון לכל ילד' }),
    )
    expect(
      JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').childSavingsAccounts,
    ).toEqual([])
  })

  it('allows one active fund per account holder and changes it from the edit form', async () => {
    const user = userEvent.setup()
    const secondFund: StudyFund = {
      ...staleStudyFund,
      id: 'study-fund-2',
      name: 'קרן שנייה',
      fundNumber: '000456',
      balanceAgorot: 234_500,
      isActive: false,
    }
    const otherOwnerFund: StudyFund = {
      ...staleStudyFund,
      id: 'study-fund-3',
      name: 'קרן של בעלת חשבון אחרת',
      fundNumber: '000789',
      accountHolder: 'בעלת חשבון אחרת',
      balanceAgorot: 400_000,
    }
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...EMPTY_DATA,
        studyFunds: [staleStudyFund, secondFund, otherOwnerFund],
      }),
    )
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'מוצרים פנסיוניים' }))
    await user.click(screen.getByRole('button', { name: 'הצגת פרטים' }))
    const ownerGroup = screen.getByRole('button', { name: /בעל החשבון.*2 קרנות/ })
    expect(ownerGroup).toHaveAttribute('aria-expanded', 'false')
    await user.click(screen.getByRole('button', { name: 'הרחבת כל הקרנות' }))
    expect(ownerGroup).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('000123')).toHaveClass('is-active')
    const balanceSummary = screen.getByRole('region', { name: 'סך יתרת הקרנות' })
    expect(within(balanceSummary).getByText(/5,234\.50/)).toBeInTheDocument()
    expect(within(balanceSummary).getByText(/2,345/)).toBeInTheDocument()
    expect(within(balanceSummary).getByText(/7,579\.50/)).toBeInTheDocument()
    expect(within(balanceSummary).getByRole('img').getAttribute('aria-label')).toContain(
      formatMoney(757_950),
    )
    await user.click(screen.getByRole('button', { name: 'כיווץ כל הקרנות' }))
    expect(screen.queryByText('000123')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'הרחבת כל הקרנות' }))

    await user.click(screen.getByRole('button', { name: 'עריכת קרן קרן שנייה' }))
    const editDialog = screen.getByRole('dialog', { name: 'עריכת קרן השתלמות' })
    await user.click(within(editDialog).getByRole('checkbox', { name: /סימון כקרן הפעילה/ }))
    await user.click(within(editDialog).getByRole('button', { name: 'שמירת קרן השתלמות' }))
    const savedFunds = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').studyFunds
    expect(savedFunds.find((fund: StudyFund) => fund.id === staleStudyFund.id).isActive).toBe(false)
    expect(savedFunds.find((fund: StudyFund) => fund.id === secondFund.id).isActive).toBe(true)

    await user.click(screen.getByRole('button', { name: 'מחיקת קרן קרן שנייה' }))
    const confirmation = screen.getByRole('alertdialog', { name: 'מחיקת קרן השתלמות' })
    await user.click(within(confirmation).getByRole('button', { name: 'מחיקת קרן השתלמות' }))

    const remainingFunds = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').studyFunds
    expect(remainingFunds).toHaveLength(2)
    expect(remainingFunds.find((fund: StudyFund) => fund.id === staleStudyFund.id).isActive).toBe(false)
    expect(remainingFunds.find((fund: StudyFund) => fund.id === otherOwnerFund.id).isActive).toBe(true)
  })

  it('shows a study fund update date and freshness without a manual update control', async () => {
    const user = userEvent.setup()
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...EMPTY_DATA,
        studyFunds: [staleStudyFund],
      }),
    )
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'מוצרים פנסיוניים' }))
    await user.click(screen.getByRole('button', { name: 'הצגת פרטים' }))
    await user.click(screen.getByRole('button', { name: 'הרחבת כל הקרנות' }))
    expect(screen.getByRole('columnheader', { name: 'עודכן לאחרונה' })).toBeInTheDocument()
    const fundRow = screen.getByRole('row', { name: /קרן בדיקה/ })
    expect(within(fundRow).getByText(formatDate(staleStudyFund.updatedAt))).toBeInTheDocument()
    expect(within(fundRow).getByText('לא עודכן במשך יותר מ-180 ימים')).toBeInTheDocument()
    expect(within(fundRow).queryByRole('button', { name: /עודכנה היום/ })).not.toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').studyFunds[0].updatedAt).toBe('2025-01-01')
  })

  it('rejects invalid study fund amounts and management fees', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'מוצרים פנסיוניים' }))
    await user.click(screen.getByRole('button', { name: 'הוספת מוצר פנסיוני' }))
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
    await user.click(within(dialog).getByRole('button', { name: 'שמירת קרן השתלמות' }))

    expect(within(dialog).getByRole('alert')).toHaveTextContent('יש להזין סכום תקין')
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()

    await user.clear(within(dialog).getByLabelText(/^סכום/))
    await user.type(within(dialog).getByLabelText(/^סכום/), '100')
    await user.clear(within(dialog).getByLabelText(/^דמי ניהול מההפקדה/))
    await user.type(within(dialog).getByLabelText(/^דמי ניהול מההפקדה/), '100.01')
    await user.click(within(dialog).getByRole('button', { name: 'שמירת קרן השתלמות' }))

    expect(within(dialog).getByRole('alert')).toHaveTextContent('דמי הניהול צריכים להיות בין 0% ל־100%')
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
