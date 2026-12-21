import type { AppData, Budget, DisplayTransaction, Transaction, TransactionType } from './types'

export const STORAGE_KEY = 'bayit-budget-data-v1'

export const DEFAULT_CATEGORIES: Record<TransactionType, string[]> = {
  expense: ['דיור', 'מזון וסופר', 'תחבורה', 'חשבונות', 'בריאות', 'פנאי', 'שונות'],
  income: ['משכורת', 'פרילנס', 'מתנות', 'אחר'],
}

export const EMPTY_DATA: AppData = {
  transactions: [],
  customCategories: { income: [], expense: [] },
  budgets: [],
}

export function localDateString(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function shiftMonth(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1)
}

export function monthLabel(date: Date): string {
  return new Intl.DateTimeFormat('he-IL', { month: 'long', year: 'numeric' }).format(date)
}

export function formatMoney(agorot: number, compact = false): string {
  return new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency: 'ILS',
    minimumFractionDigits: compact || agorot % 100 === 0 ? 0 : 2,
    maximumFractionDigits: compact ? 1 : 2,
    notation: compact ? 'compact' : 'standard',
  }).format(agorot / 100)
}

export function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'short' }).format(
    new Date(year, month - 1, day),
  )
}

export function createSampleData(today = new Date()): AppData {
  const transactions: Transaction[] = []
  const currentMonth = new Date(today.getFullYear(), today.getMonth(), 1)
  const addSample = (
    id: string,
    offset: number,
    day: number,
    type: TransactionType,
    amount: number,
    category: string,
    description: string,
    recurring = false,
  ) => {
    const targetMonth = shiftMonth(currentMonth, offset)
    const lastDay = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate()
    transactions.push({
      id: `sample-${id}`,
      type,
      amount: amount * 100,
      category,
      date: localDateString(new Date(targetMonth.getFullYear(), targetMonth.getMonth(), Math.min(day, lastDay))),
      description,
      recurring,
    })
  }

  addSample('salary', -5, 1, 'income', 14500, 'משכורת', 'משכורת חודשית', true)
  addSample('rent', -5, 5, 'expense', 5200, 'דיור', 'שכר דירה', true)

  const monthlyExamples = [
    { food: 1850, transport: 520, bills: 760, health: 240, leisure: 680, freelance: 1800 },
    { food: 2140, transport: 440, bills: 690, health: 0, leisure: 530, freelance: 2200 },
    { food: 1960, transport: 610, bills: 820, health: 310, leisure: 840, freelance: 1500 },
    { food: 2050, transport: 480, bills: 730, health: 190, leisure: 620, freelance: 2600 },
    { food: 2280, transport: 550, bills: 780, health: 0, leisure: 910, freelance: 2100 },
    { food: 1890, transport: 470, bills: 710, health: 260, leisure: 570, freelance: 1900 },
  ]
  monthlyExamples.forEach((entry, index) => {
    const offset = index - 5
    addSample(`food-${index}`, offset, 8, 'expense', entry.food, 'מזון וסופר', 'קניות שבועיות')
    addSample(`transport-${index}`, offset, 12, 'expense', entry.transport, 'תחבורה', 'דלק ותחבורה ציבורית')
    addSample(`bills-${index}`, offset, 18, 'expense', entry.bills, 'חשבונות', 'חשבונות חודשיים')
    if (entry.health > 0) {
      addSample(`health-${index}`, offset, 21, 'expense', entry.health, 'בריאות', 'בית מרקחת')
    }
    addSample(`leisure-${index}`, offset, 25, 'expense', entry.leisure, 'פנאי', 'בילוי משפחתי')
    addSample(`freelance-${index}`, offset, 15, 'income', entry.freelance, 'פרילנס', 'פרויקט צד')
  })

  return {
    ...EMPTY_DATA,
    transactions,
    budgets: [
      {
        id: 'sample-budget-monthly',
        month: monthKey(currentMonth),
        category: null,
        limit: 11500 * 100,
      },
      {
        id: 'sample-budget-food',
        month: monthKey(currentMonth),
        category: 'מזון וסופר',
        limit: 2500 * 100,
      },
    ],
  }
}

export function getMonthTransactions(transactions: Transaction[], month: Date): DisplayTransaction[] {
  const selectedKey = monthKey(month)
  const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const result: DisplayTransaction[] = []

  for (const transaction of transactions) {
    const [year, monthNumber, day] = transaction.date.split('-').map(Number)
    const sourceDate = new Date(year, monthNumber - 1, day)
    const sourceMonth = monthKey(sourceDate)
    if (sourceMonth === selectedKey) {
      result.push({ ...transaction, occurrenceMonth: selectedKey })
    } else if (transaction.recurring && sourceMonth < selectedKey) {
      const occurrenceDate = localDateString(
        new Date(month.getFullYear(), month.getMonth(), Math.min(day, lastDay)),
      )
      result.push({ ...transaction, date: occurrenceDate, occurrenceMonth: selectedKey })
    }
  }
  return result
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

function isTransaction(value: unknown): value is Transaction {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    (value.type === 'income' || value.type === 'expense') &&
    typeof value.amount === 'number' &&
    Number.isSafeInteger(value.amount) &&
    value.amount > 0 &&
    typeof value.category === 'string' &&
    typeof value.date === 'string' &&
    isValidDate(value.date) &&
    typeof value.description === 'string' &&
    typeof value.recurring === 'boolean'
  )
}

function isBudget(value: unknown): value is Budget {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.month === 'string' &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(value.month) &&
    (value.category === null || typeof value.category === 'string') &&
    typeof value.limit === 'number' &&
    Number.isSafeInteger(value.limit) &&
    value.limit > 0
  )
}

export function validateAppData(value: unknown): AppData {
  if (!isRecord(value) || !Array.isArray(value.transactions) || !value.transactions.every(isTransaction)) {
    throw new Error('קובץ הגיבוי אינו מכיל רשימת תנועות תקינה.')
  }
  if (!Array.isArray(value.budgets) || !value.budgets.every(isBudget)) {
    throw new Error('קובץ הגיבוי אינו מכיל יעדי תקציב תקינים.')
  }

  const categories = isRecord(value.customCategories) ? value.customCategories : {}
  const income = categories.income
  const expense = categories.expense
  if (
    !Array.isArray(income) ||
    !income.every((category) => typeof category === 'string') ||
    !Array.isArray(expense) ||
    !expense.every((category) => typeof category === 'string')
  ) {
    throw new Error('קובץ הגיבוי מכיל קטגוריות לא תקינות.')
  }

  return {
    transactions: value.transactions,
    budgets: value.budgets,
    customCategories: { income, expense },
  }
}

export function loadAppData(): { data: AppData; error: string | null } {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return { data: createSampleData(), error: null }
    return { data: validateAppData(JSON.parse(saved)), error: null }
  } catch (error) {
    return {
      data: createSampleData(),
      error: error instanceof Error ? `לא ניתן לטעון נתונים שמורים: ${error.message}` : 'לא ניתן לטעון נתונים שמורים.',
    }
  }
}

export function downloadFile(name: string, content: string, type: string): void {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

function csvCell(value: string): string {
  const safeValue = /^[=+\-@]/.test(value) ? `'${value}` : value
  return `"${safeValue.replaceAll('"', '""')}"`
}

export function transactionsToCsv(transactions: Transaction[]): string {
  const header = ['תאריך', 'סוג', 'סכום בש"ח', 'קטגוריה', 'תיאור', 'חוזר מדי חודש']
  const rows = transactions.map((transaction) => [
    transaction.date,
    transaction.type === 'income' ? 'הכנסה' : 'הוצאה',
    (transaction.amount / 100).toFixed(2),
    transaction.category,
    transaction.description,
    transaction.recurring ? 'כן' : 'לא',
  ])
  return `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')}`
}
