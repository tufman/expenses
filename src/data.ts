import type {
  AppData,
  Budget,
  CategoryOption,
  DisplayTransaction,
  ExpenseCategoryGroup,
  Transaction,
  TransactionType,
} from './types'

export const STORAGE_KEY = 'bayit-budget-data-v1'

export const DEFAULT_CATEGORIES: Record<TransactionType, string[]> = {
  expense: [],
  income: ['משכורת', 'פרילנס', 'מתנות', 'אחר'],
}

export const DEFAULT_EXPENSE_CATEGORIES: ExpenseCategoryGroup[] = [
  { name: 'קבועות', subcategories: ['קיבוץ חודשי', 'קניות אוכל', 'אורי ואביה - ירקון'] },
  {
    name: 'חסכון ילדים',
    subcategories: [
      'הראל גמל להשקעה מיה ושי',
      'הראל חיסכון יונתן',
      'הראל חיסכון אורי',
      'הראל חיסכון אביתר',
    ],
  },
  { name: 'סלולארי', subcategories: ['תוכניות מיה וילדים'] },
]

export const EMPTY_DATA: AppData = {
  transactions: [],
  customCategories: { income: [], expense: [] },
  customExpenseCategories: [],
  budgets: [],
}

export function getExpenseCategoryGroups(custom: ExpenseCategoryGroup[]): ExpenseCategoryGroup[] {
  const groups = new Map<string, string[]>()
  for (const group of [...DEFAULT_EXPENSE_CATEGORIES, ...custom]) {
    const subcategories = groups.get(group.name) ?? []
    for (const subcategory of group.subcategories) {
      if (!subcategories.includes(subcategory)) subcategories.push(subcategory)
    }
    groups.set(group.name, subcategories)
  }
  return [...groups.entries()].map(([name, subcategories]) => ({ name, subcategories }))
}

export function expenseCategoryKey(mainCategory: string, subcategory: string): string {
  return JSON.stringify([mainCategory, subcategory])
}

export function transactionCategoryKey(transaction: Transaction): string {
  return transaction.mainCategory && transaction.subcategory
    ? expenseCategoryKey(transaction.mainCategory, transaction.subcategory)
    : transaction.category
}

export function transactionCategoryLabel(transaction: Transaction): string {
  return transaction.mainCategory && transaction.subcategory
    ? `${transaction.mainCategory} · ${transaction.subcategory}`
    : transaction.category
}

export function getExpenseCategoryOptions(
  groups: ExpenseCategoryGroup[],
  legacyCategories: string[] = [],
): CategoryOption[] {
  const options = groups.flatMap((group) =>
    group.subcategories.map((subcategory) => ({
      value: expenseCategoryKey(group.name, subcategory),
      label: `${group.name} · ${subcategory}`,
    })),
  )
  const knownValues = new Set(options.map((option) => option.value))
  for (const category of legacyCategories) {
    if (!knownValues.has(category)) {
      options.push({ value: category, label: category })
      knownValues.add(category)
    }
  }
  return options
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
  const expensesMonth = currentMonth
  const addSample = (
    id: string,
    offset: number,
    day: number,
    type: TransactionType,
    amount: number,
    category: string,
    description: string,
    recurring = false,
  ): Transaction => {
    const targetMonth = shiftMonth(currentMonth, offset)
    const lastDay = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate()
    const transaction: Transaction = {
      id: `sample-${id}`,
      type,
      amount: amount * 100,
      category,
      date: localDateString(new Date(targetMonth.getFullYear(), targetMonth.getMonth(), Math.min(day, lastDay))),
      description,
      recurring,
    }
    transactions.push(transaction)
    return transaction
  }

  addSample('income-shai', 0, 1, 'income', 20000, 'משכורת', 'משכורת שי', true)
  addSample('income-maya', 0, 5, 'income', 13000, 'משכורת', 'משכורת מיה', true)
  addSample('income-child-benefit', 0, 10, 'income', 276, 'אחר', 'קצבת ילדים', true)
  addSample('income-parents', 0, 15, 'income', 450, 'אחר', 'אמא ואבא עבור ילדים', true)
  const kibbutzPayment = addSample(
    'kibbutz-payment',
    0,
    1,
    'expense',
    1935,
    'קיבוץ חודשי',
    'תשלום לקיבוץ - הוצאה חודשית קבועה',
  )
  kibbutzPayment.mainCategory = 'קבועות'
  kibbutzPayment.subcategory = 'קיבוץ חודשי'
  const foodShopping = addSample(
    'food-shopping',
    0,
    1,
    'expense',
    7000,
    'קניות אוכל',
    'קניות אוכל - הוצאה חודשית קבועה',
  )
  foodShopping.mainCategory = 'קבועות'
  foodShopping.subcategory = 'קניות אוכל'

  return {
    ...EMPTY_DATA,
    transactions,
    customCategories: { income: [], expense: [] },
    budgets: [
      {
        id: 'sample-budget-monthly',
        month: monthKey(expensesMonth),
        category: null,
        limit: 11500 * 100,
      },
      {
        id: 'sample-budget-food',
        month: monthKey(expensesMonth),
        category: expenseCategoryKey('קבועות', 'קניות אוכל'),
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
    const isInRange = !transaction.endMonth || selectedKey <= transaction.endMonth
    if (sourceMonth === selectedKey && isInRange) {
      result.push({ ...transaction, occurrenceMonth: selectedKey })
    } else if (transaction.recurring && sourceMonth < selectedKey && isInRange) {
      const occurrenceDate = localDateString(
        new Date(month.getFullYear(), month.getMonth(), Math.min(day, lastDay)),
      )
      result.push({ ...transaction, date: occurrenceDate, occurrenceMonth: selectedKey })
    }
  }
  return result
}

export function applyRecurringEdit(
  transactions: Transaction[],
  previous: Transaction,
  values: Omit<Transaction, 'id'>,
  month: Date,
  nextId: string,
): Transaction[] {
  const selectedMonth = monthKey(month)
  const startMonth = previous.date.slice(0, 7)
  if (!previous.recurring || selectedMonth <= startMonth) {
    const updated = { ...previous, ...values, id: previous.id }
    return transactions.map((transaction) => transaction.id === previous.id ? updated : transaction)
  }

  const previousMonth = monthKey(shiftMonth(month, -1))
  const previousSegment = { ...previous, endMonth: previousMonth }
  const nextSegment: Transaction = { ...values, id: nextId }
  return transactions
    .map((transaction) => transaction.id === previous.id ? previousSegment : transaction)
    .concat(nextSegment)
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

function isValidEndMonth(value: Record<string, unknown>): boolean {
  if (value.endMonth === undefined || value.endMonth === null) return true
  return (
    typeof value.endMonth === 'string' &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(value.endMonth) &&
    typeof value.date === 'string' &&
    value.endMonth >= value.date.slice(0, 7)
  )
}

function isTransaction(value: unknown): value is Transaction {
  const hasMainCategory = isRecord(value) && value.mainCategory !== undefined
  const hasSubcategory = isRecord(value) && value.subcategory !== undefined
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    (value.type === 'income' || value.type === 'expense') &&
    typeof value.amount === 'number' &&
    Number.isSafeInteger(value.amount) &&
    value.amount > 0 &&
    typeof value.category === 'string' &&
    (value.paymentMethod === undefined ||
      (value.type === 'expense' &&
        (value.paymentMethod === 'cash' || value.paymentMethod === 'credit'))) &&
    hasMainCategory === hasSubcategory &&
    (!hasMainCategory || value.type === 'expense') &&
    (!hasMainCategory ||
      (typeof value.mainCategory === 'string' &&
        value.mainCategory.length > 0 &&
        typeof value.subcategory === 'string' &&
        value.subcategory.length > 0)) &&
    typeof value.date === 'string' &&
    isValidDate(value.date) &&
    typeof value.description === 'string' &&
    typeof value.recurring === 'boolean' &&
    isValidEndMonth(value)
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
  const customExpenseCategories = value.customExpenseCategories ?? []
  if (
    !Array.isArray(customExpenseCategories) ||
    !customExpenseCategories.every((group) =>
      isRecord(group) &&
      typeof group.name === 'string' &&
      group.name.length > 0 &&
      Array.isArray(group.subcategories) &&
      group.subcategories.length > 0 &&
      group.subcategories.every((subcategory) => typeof subcategory === 'string' && subcategory.length > 0),
    )
  ) {
    throw new Error('קובץ הגיבוי מכיל קטגוריות הוצאות לא תקינות.')
  }

  return {
    transactions: value.transactions,
    budgets: value.budgets,
    customCategories: { income, expense },
    customExpenseCategories,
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
  const header = ['תאריך', 'סוג', 'סכום בש"ח', 'קטגוריה', 'אמצעי תשלום', 'תיאור', 'חוזר מדי חודש']
  const rows = transactions.map((transaction) => [
    transaction.date,
    transaction.type === 'income' ? 'הכנסה' : 'הוצאה',
    (transaction.amount / 100).toFixed(2),
    transactionCategoryLabel(transaction),
    transaction.paymentMethod === 'cash' ? 'מזומן' : transaction.paymentMethod === 'credit' ? 'אשראי' : '',
    transaction.description,
    transaction.recurring ? 'כן' : 'לא',
  ])
  return `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')}`
}
