import { describe, expect, it } from 'vitest'
import { applyRecurringDeleteFromMonth, applyRecurringEdit, getMonthTransactions } from './data'
import type { Transaction } from './types'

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
