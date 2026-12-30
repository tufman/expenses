import { afterEach, describe, expect, it } from 'vitest'
import {
  EMPTY_DATA,
  STORAGE_KEY,
  applyRecurringDeleteFromMonth,
  applyRecurringEdit,
  getInvestmentProvidentFundSummary,
  getMonthTransactions,
  getStudyFundBalanceSummary,
  getUpdateFreshnessColor,
  loadAppData,
  localDateString,
  validateAppData,
} from './data'
import type {
  ChildSavingsAccount,
  InvestmentProvidentFund,
  PensionFund,
  ProvidentFund,
  StudyFund,
  Transaction,
} from './types'

const recurringExpense: Transaction = {
  id: 'rent-series',
  seriesId: 'rent-series',
  type: 'expense',
  amount: 100_000,
  category: 'שכירות',
  date: '2026-01-15',
  description: 'שכירות',
  recurring: true,
}

const studyFund: StudyFund = {
  id: 'study-fund-1',
  name: 'קרן השתלמות',
  fundNumber: '000123',
  managingBody: 'גוף מנהל',
  accountHolder: 'בעל החשבון',
  balanceAgorot: 123_456,
  managementFeeBasisPoints: 35,
  eligibilityDate: '2030-01-01',
  updatedAt: '2026-12-30',
  isActive: true,
}

const pensionFund: PensionFund = {
  id: 'pension-fund-1',
  name: 'קרן פנסיה',
  fundNumber: '000654',
  managingBody: 'גוף מנהל',
  accountHolder: 'בעל החשבון',
  balanceAgorot: 123_456,
  managementFeeDepositBasisPoints: 25,
  managementFeeSavingsBasisPoints: 15,
  determiningSalaryAgorot: 1_000_000,
  employeeBenefitsAgorot: 60_000,
  employerBenefitsAgorot: 50_000,
  severancePayAgorot: 15_000,
  updatedAt: '2026-12-30',
}

const providentFund: ProvidentFund = {
  id: 'provident-fund-1',
  name: 'קופת גמל',
  fundNumber: '000789',
  managingBody: 'גוף מנהל',
  accountHolder: 'בעל החשבון',
  balanceAgorot: 234_567,
  managementFeeBasisPoints: null,
  eligibilityDate: null,
  updatedAt: '2026-12-30',
  notes: 'הערה לדוגמה',
}

const investmentProvidentFund: InvestmentProvidentFund = {
  id: 'investment-provident-fund-1',
  name: 'קופת גמל להשקעה',
  fundNumber: '000456',
  managingBody: 'גוף מנהל',
  accountHolder: 'בעל החשבון',
  balanceAgorot: 345_678,
  monthlyDepositAgorot: null,
  managementFeeBasisPoints: null,
  updatedAt: '2026-12-30',
}

const childSavingsAccount: ChildSavingsAccount = {
  id: 'child-savings-1',
  accountHolder: 'בעל החשבון',
  fundNumber: '000321',
  managingBody: 'גוף מנהל',
  balanceAgorot: 123_456,
  notes: 'הערה לדוגמה',
}

describe('recurring transaction series', () => {
  it('clamps the 31st to the last day of shorter months and respects the series end month', () => {
    const leapYearSeries: Transaction = {
      ...recurringExpense,
      date: '2024-01-31',
      endMonth: '2024-03',
    }
    const nonLeapYearSeries: Transaction = {
      ...recurringExpense,
      id: 'rent-series-2025',
      seriesId: 'rent-series-2025',
      date: '2025-01-31',
    }

    expect(getMonthTransactions([leapYearSeries], new Date(2024, 1, 1))).toMatchObject([
      { date: '2024-02-29', occurrenceMonth: '2024-02' },
    ])
    expect(getMonthTransactions([leapYearSeries], new Date(2024, 2, 1))).toMatchObject([
      { date: '2024-03-31', occurrenceMonth: '2024-03' },
    ])
    expect(getMonthTransactions([leapYearSeries], new Date(2024, 3, 1))).toHaveLength(0)

    expect(getMonthTransactions([nonLeapYearSeries], new Date(2025, 1, 1))).toMatchObject([
      { date: '2025-02-28', occurrenceMonth: '2025-02' },
    ])
    expect(getMonthTransactions([nonLeapYearSeries], new Date(2025, 2, 1))).toMatchObject([
      { date: '2025-03-31', occurrenceMonth: '2025-03' },
    ])
  })

  it('applies an edit from the selected month while preserving earlier occurrences', () => {
    const values: Omit<Transaction, 'id'> = {
      type: 'expense',
      amount: 120_000,
      category: 'שכירות',
      date: '2026-03-20',
      description: 'שכירות מעודכנת',
      recurring: true,
    }

    const edited = applyRecurringEdit(
      [recurringExpense],
      recurringExpense,
      values,
      new Date(2026, 2, 1),
      'rent-series-from-march',
    )

    expect(edited).toHaveLength(2)
    expect(edited[0]).toMatchObject({
      id: 'rent-series',
      amount: 100_000,
      endMonth: '2026-02',
    })
    expect(edited[1]).toMatchObject({
      id: 'rent-series-from-march',
      amount: 120_000,
      date: '2026-03-20',
      seriesId: 'rent-series',
    })
    expect(getMonthTransactions(edited, new Date(2026, 1, 1)).map(({ amount }) => amount)).toEqual([
      100_000,
    ])
    expect(getMonthTransactions(edited, new Date(2026, 2, 1)).map(({ amount }) => amount)).toEqual([
      120_000,
    ])
    expect(getMonthTransactions(edited, new Date(2026, 3, 1)).map(({ amount }) => amount)).toEqual([
      120_000,
    ])
  })

  it('edits the selected and later linked segments without changing earlier segments', () => {
    const januarySegment: Transaction = {
      ...recurringExpense,
      endMonth: '2026-02',
    }
    const marchSegment: Transaction = {
      ...recurringExpense,
      id: 'rent-series-march',
      date: '2026-03-10',
      endMonth: '2026-06',
    }
    const julySegment: Transaction = {
      ...recurringExpense,
      id: 'rent-series-july',
      date: '2026-07-10',
      endMonth: null,
    }
    const values: Omit<Transaction, 'id'> = {
      type: 'expense',
      amount: 120_000,
      category: 'שכירות',
      date: '2026-05-20',
      description: 'שכירות מעודכנת',
      recurring: true,
    }

    const edited = applyRecurringEdit(
      [januarySegment, marchSegment, julySegment],
      marchSegment,
      values,
      new Date(2026, 4, 1),
      'rent-series-from-may',
    )

    expect(edited).toHaveLength(4)
    expect(edited[0]).toMatchObject({
      id: 'rent-series',
      amount: 100_000,
      endMonth: '2026-02',
    })
    expect(edited[1]).toMatchObject({
      id: 'rent-series-march',
      amount: 100_000,
      endMonth: '2026-04',
    })
    expect(edited[2]).toMatchObject({
      id: 'rent-series-from-may',
      amount: 120_000,
      date: '2026-05-20',
      endMonth: '2026-06',
    })
    expect(edited[3]).toMatchObject({
      id: 'rent-series-july',
      amount: 120_000,
      date: '2026-07-20',
      endMonth: null,
    })
    expect(getMonthTransactions(edited, new Date(2026, 3, 1)).map(({ amount }) => amount)).toEqual([
      100_000,
    ])
    expect(getMonthTransactions(edited, new Date(2026, 4, 1)).map(({ amount }) => amount)).toEqual([
      120_000,
    ])
    expect(getMonthTransactions(edited, new Date(2026, 5, 1)).map(({ amount }) => amount)).toEqual([
      120_000,
    ])
    expect(getMonthTransactions(edited, new Date(2026, 6, 1)).map(({ amount }) => amount)).toEqual([
      120_000,
    ])
  })

  it('ends a recurring series before the selected month when deleting it', () => {
    const unrelatedExpense: Transaction = {
      ...recurringExpense,
      id: 'one-time-expense',
      seriesId: undefined,
      recurring: false,
      date: '2026-01-10',
      description: 'הוצאה חד פעמית',
    }

    const remaining = applyRecurringDeleteFromMonth(
      [recurringExpense, unrelatedExpense],
      recurringExpense,
      new Date(2026, 2, 1),
    )

    expect(remaining).toHaveLength(2)
    expect(remaining[0]).toMatchObject({
      id: 'rent-series',
      endMonth: '2026-02',
    })
    expect(remaining[1]).toEqual(unrelatedExpense)
    expect(getMonthTransactions(remaining, new Date(2026, 1, 1)).map(({ id }) => id)).toContain(
      'rent-series',
    )
    expect(getMonthTransactions(remaining, new Date(2026, 2, 1)).map(({ id }) => id)).not.toContain(
      'rent-series',
    )
  })

  it('deletes only the selected and later linked segments from a split series', () => {
    const januarySegment: Transaction = {
      ...recurringExpense,
      endMonth: '2026-02',
    }
    const marchSegment: Transaction = {
      ...recurringExpense,
      id: 'rent-series-march',
      date: '2026-03-10',
      endMonth: '2026-06',
    }
    const julySegment: Transaction = {
      ...recurringExpense,
      id: 'rent-series-july',
      date: '2026-07-10',
      endMonth: null,
    }
    const unrelatedExpense: Transaction = {
      ...recurringExpense,
      id: 'unrelated-expense',
      seriesId: undefined,
      recurring: false,
      date: '2026-05-03',
      description: 'הוצאה אחרת',
    }

    const remaining = applyRecurringDeleteFromMonth(
      [januarySegment, marchSegment, julySegment, unrelatedExpense],
      marchSegment,
      new Date(2026, 4, 1),
    )

    expect(remaining).toHaveLength(3)
    expect(remaining[0]).toMatchObject({ id: 'rent-series', endMonth: '2026-02' })
    expect(remaining[1]).toMatchObject({
      id: 'rent-series-march',
      endMonth: '2026-04',
    })
    expect(remaining[2]).toEqual(unrelatedExpense)
    expect(getMonthTransactions(remaining, new Date(2026, 3, 1)).map(({ id }) => id)).toContain(
      'rent-series-march',
    )
    expect(getMonthTransactions(remaining, new Date(2026, 4, 1)).map(({ id }) => id)).toEqual([
      'unrelated-expense',
    ])
  })
})

describe('study fund data', () => {
  it('migrates older app data without a study-fund collection', () => {
    const migrated = validateAppData({
      transactions: [],
      budgets: [],
      customCategories: { income: [], expense: [] },
      customExpenseCategories: [],
    })

    expect(migrated).toEqual({ ...EMPTY_DATA, studyFunds: [] })
  })

  it('migrates older backups into per-fund active flags', () => {
    const migrated = validateAppData({
      ...EMPTY_DATA,
      studyFunds: [{ ...studyFund, isActive: undefined }],
      activeStudyFundId: studyFund.id,
    })

    expect(migrated.studyFunds[0].isActive).toBe(true)
    const preActiveBackup = validateAppData({
      ...EMPTY_DATA,
      studyFunds: [{ ...studyFund, isActive: undefined }],
    })
    expect(preActiveBackup.studyFunds[0].isActive).toBe(true)
  })

  it('validates study fund amounts, fees, dates, and unique ids', () => {
    expect(validateAppData({ ...EMPTY_DATA, studyFunds: [studyFund] }).studyFunds).toEqual([studyFund])
    expect(() =>
      validateAppData({
        ...EMPTY_DATA,
        studyFunds: [{ ...studyFund, balanceAgorot: 1.5 }],
      }),
    ).toThrow(/קרנות השתלמות לא תקינות/)
    expect(() =>
      validateAppData({
        ...EMPTY_DATA,
        studyFunds: [{ ...studyFund, managementFeeBasisPoints: 10_001 }],
      }),
    ).toThrow(/קרנות השתלמות לא תקינות/)
    expect(() =>
      validateAppData({
        ...EMPTY_DATA,
        studyFunds: [{ ...studyFund, eligibilityDate: '2026-02-30' }],
      }),
    ).toThrow(/קרנות השתלמות לא תקינות/)
    expect(() =>
      validateAppData({
        ...EMPTY_DATA,
        studyFunds: [studyFund, { ...studyFund }],
      }),
    ).toThrow(/מזהי קרנות השתלמות כפולים/)
    expect(() =>
      validateAppData({
        ...EMPTY_DATA,
        studyFunds: [
          studyFund,
          { ...studyFund, id: 'study-fund-2', fundNumber: '000124' },
        ],
      }),
    ).toThrow(/יותר מקרן פעילה אחת לאותו בעל חשבון/)
    expect(
      validateAppData({
        ...EMPTY_DATA,
        studyFunds: [
          studyFund,
          {
            ...studyFund,
            id: 'study-fund-2',
            fundNumber: '000124',
            accountHolder: 'בעלת חשבון',
          },
        ],
      }).studyFunds.filter((fund) => fund.isActive),
    ).toHaveLength(2)
  })

  it('sums active, inactive, and total study fund balances', () => {
    const inactiveFund: StudyFund = {
      ...studyFund,
      id: 'study-fund-2',
      fundNumber: '000456',
      balanceAgorot: 234_500,
      isActive: false,
    }

    expect(getStudyFundBalanceSummary([studyFund, inactiveFund])).toEqual({
      activeAgorot: 123_456,
      inactiveAgorot: 234_500,
      totalAgorot: 357_956,
    })
  })

  it('accepts optional provident-fund fee and eligibility fields', () => {
    expect(
      validateAppData({ ...EMPTY_DATA, providentFunds: [providentFund] }).providentFunds,
    ).toEqual([providentFund])
    expect(() =>
      validateAppData({
        ...EMPTY_DATA,
        providentFunds: [{ ...providentFund, managementFeeBasisPoints: 10_001 }],
      }),
    ).toThrow(/קופות גמל לא תקינות/)
    expect(() =>
      validateAppData({
        ...EMPTY_DATA,
        providentFunds: [{ ...providentFund, eligibilityDate: '2026-02-30' }],
      }),
    ).toThrow(/קופות גמל לא תקינות/)
  })

  it('validates pension-fund amounts, fees, unique ids, and migrates stored rates', () => {
    expect(
      validateAppData({ ...EMPTY_DATA, pensionFunds: [pensionFund] }).pensionFunds,
    ).toEqual([pensionFund])
    expect(
      validateAppData({ ...EMPTY_DATA, pensionFunds: undefined }).pensionFunds,
    ).toEqual([])
    expect(() =>
      validateAppData({
        ...EMPTY_DATA,
        pensionFunds: [{ ...pensionFund, employeeBenefitsAgorot: 1.5 }],
      }),
    ).toThrow(/קרנות פנסיה לא תקינות/)
    expect(
      validateAppData({
        ...EMPTY_DATA,
        pensionFunds: [{
          ...pensionFund,
          employeeBenefitsAgorot: undefined,
          employerBenefitsAgorot: undefined,
          severancePayAgorot: undefined,
          employeeContributionAgorot: 60_000,
          employerContributionAgorot: 65_000,
          employeeContributionBasisPoints: 600,
          employerContributionBasisPoints: 650,
        }],
      }).pensionFunds,
    ).toEqual([{
      ...pensionFund,
      employerBenefitsAgorot: 65_000,
      severancePayAgorot: 0,
    }])
    expect(() =>
      validateAppData({
        ...EMPTY_DATA,
        pensionFunds: [{ ...pensionFund, managementFeeSavingsBasisPoints: 10_001 }],
      }),
    ).toThrow(/קרנות פנסיה לא תקינות/)
    expect(() =>
      validateAppData({
        ...EMPTY_DATA,
        pensionFunds: [pensionFund, { ...pensionFund }],
      }),
    ).toThrow(/מזהי קרנות פנסיה כפולים/)
  })

  it('validates optional monthly deposits for investment provident funds', () => {
    expect(
      validateAppData({
        ...EMPTY_DATA,
        investmentProvidentFunds: [investmentProvidentFund],
      }).investmentProvidentFunds,
    ).toEqual([investmentProvidentFund])
    expect(() =>
      validateAppData({
        ...EMPTY_DATA,
        investmentProvidentFunds: [
          { ...investmentProvidentFund, monthlyDepositAgorot: -1 },
        ],
      }),
    ).toThrow(/קופות גמל להשקעה לא תקינות/)
    expect(() =>
      validateAppData({
        ...EMPTY_DATA,
        investmentProvidentFunds: [
          { ...investmentProvidentFund, monthlyDepositAgorot: 1.5 },
        ],
      }),
    ).toThrow(/קופות גמל להשקעה לא תקינות/)
  })

  it('sums investment provident fund balances and fixed monthly deposits', () => {
    const fundWithDeposit: InvestmentProvidentFund = {
      ...investmentProvidentFund,
      id: 'investment-provident-fund-2',
      balanceAgorot: 100_000,
      monthlyDepositAgorot: 12_345,
    }

    expect(
      getInvestmentProvidentFundSummary([investmentProvidentFund, fundWithDeposit]),
    ).toEqual({
      balanceAgorot: 445_678,
      monthlyDepositAgorot: 12_345,
    })
  })

  it('validates child-savings account details and amounts', () => {
    expect(
      validateAppData({
        ...EMPTY_DATA,
        childSavingsAccounts: [childSavingsAccount],
      }).childSavingsAccounts,
    ).toEqual([childSavingsAccount])
    expect(() =>
      validateAppData({
        ...EMPTY_DATA,
        childSavingsAccounts: [
          { ...childSavingsAccount, balanceAgorot: -1 },
        ],
      }),
    ).toThrow(/חשבונות חיסכון לכל ילד לא תקינים/)
    expect(() =>
      validateAppData({
        ...EMPTY_DATA,
        childSavingsAccounts: [
          { ...childSavingsAccount, fundNumber: ' ' },
        ],
      }),
    ).toThrow(/חשבונות חיסכון לכל ילד לא תקינים/)
    const legacyAccount = {
      id: childSavingsAccount.id,
      accountHolder: childSavingsAccount.accountHolder,
      fundNumber: childSavingsAccount.fundNumber,
      balanceAgorot: childSavingsAccount.balanceAgorot,
      notes: childSavingsAccount.notes,
    }
    expect(
      validateAppData({
        ...EMPTY_DATA,
        childSavingsAccounts: [legacyAccount],
      }).childSavingsAccounts[0].managingBody,
    ).toBe('')
  })

  it('uses the existing 90-day and 180-day freshness thresholds', () => {
    const today = new Date(2026, 11, 30)
    const daysAgo = (days: number) => {
      const date = new Date(today)
      date.setDate(date.getDate() - days)
      return localDateString(date)
    }

    expect(getUpdateFreshnessColor(daysAgo(90), today)).toBe('green')
    expect(getUpdateFreshnessColor(daysAgo(91), today)).toBe('yellow')
    expect(getUpdateFreshnessColor(daysAgo(180), today)).toBe('yellow')
    expect(getUpdateFreshnessColor(daysAgo(181), today)).toBe('red')
    expect(getUpdateFreshnessColor('2027-01-01', today)).toBe('green')
  })

  it('loads older saved app data from the existing key without losing it', () => {
    const legacyTransaction: Transaction = {
      id: 'legacy-income',
      type: 'income',
      amount: 250_000,
      category: 'משכורת',
      date: '2026-04-01',
      description: 'משכורת',
      recurring: false,
    }
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        transactions: [legacyTransaction],
        budgets: [],
        customCategories: { income: [], expense: [] },
        customExpenseCategories: [],
      }),
    )

    const loaded = loadAppData()

    expect(loaded.error).toBeNull()
    expect(loaded.data.studyFunds).toEqual([])
    expect(loaded.data.providentFunds).toEqual([])
    expect(loaded.data.investmentProvidentFunds).toEqual([])
    expect(loaded.data.childSavingsAccounts).toEqual([])
    expect(loaded.data.transactions).toHaveLength(1)
    expect(loaded.data.transactions[0]).toMatchObject(legacyTransaction)
  })

  afterEach(() => localStorage.removeItem(STORAGE_KEY))
})
