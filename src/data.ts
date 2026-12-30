import type {
  AppData,
  AmountCalculation,
  Budget,
  CategoryOption,
  ChildSavingsAccount,
  DisplayTransaction,
  ExpenseCategoryGroup,
  InvestmentProvidentFund,
  PensionFund,
  ProvidentFund,
  StudyFund,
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

const CHILD_SAVINGS_GROUP_NAMES = new Set(['חסכון ילדים', 'חיסכון ילדים'])
const CHILD_SAVINGS_SUBCATEGORIES = new Set(
  DEFAULT_EXPENSE_CATEGORIES.find((group) => CHILD_SAVINGS_GROUP_NAMES.has(group.name))?.subcategories ?? [],
)

export function isChildSavingsInvestmentCategory(
  mainCategory: string | undefined,
  subcategory: string,
): boolean {
  return mainCategory
    ? CHILD_SAVINGS_GROUP_NAMES.has(mainCategory)
    : CHILD_SAVINGS_SUBCATEGORIES.has(subcategory)
}

export const EMPTY_DATA: AppData = {
  transactions: [],
  customCategories: { income: [], expense: [] },
  customExpenseCategories: [],
  budgets: [],
  studyFunds: [],
  pensionFunds: [],
  providentFunds: [],
  investmentProvidentFunds: [],
  childSavingsAccounts: [],
}

export function normalizeAccountHolder(accountHolder: string): string {
  return accountHolder.trim().replace(/\s+/g, ' ').toLocaleLowerCase('he-IL')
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

export function backupFileName(date = new Date()): string {
  const datePart = localDateString(date)
  const timePart = [
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds(),
  ].map((part, index) => String(part).padStart(index === 3 ? 3 : 2, '0')).join('-')
  return `budget-backup-${datePart}-${timePart}.json`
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

export function getStudyFundBalanceSummary(funds: StudyFund[]) {
  return funds.reduce(
    (summary, fund) => {
      summary.totalAgorot += fund.balanceAgorot
      if (fund.isActive) summary.activeAgorot += fund.balanceAgorot
      else summary.inactiveAgorot += fund.balanceAgorot
      return summary
    },
    { activeAgorot: 0, inactiveAgorot: 0, totalAgorot: 0 },
  )
}

export function getInvestmentProvidentFundSummary(funds: InvestmentProvidentFund[]) {
  return funds.reduce(
    (summary, fund) => {
      summary.balanceAgorot += fund.balanceAgorot
      summary.monthlyDepositAgorot += fund.monthlyDepositAgorot ?? 0
      return summary
    },
    { balanceAgorot: 0, monthlyDepositAgorot: 0 },
  )
}

export function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'short' }).format(
    new Date(year, month - 1, day),
  )
}

export function formatDateWithYear(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(year, month - 1, day),
  )
}

export function getUpdateFreshnessColor(
  updatedAt: string,
  today = new Date(),
): 'green' | 'yellow' | 'red' {
  const [updatedYear, updatedMonth, updatedDay] = updatedAt.split('-').map(Number)
  const updatedTime = Date.UTC(updatedYear, updatedMonth - 1, updatedDay)
  const todayTime = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  const daysSinceUpdate = Math.max(0, Math.floor((todayTime - updatedTime) / 86_400_000))

  if (daysSinceUpdate <= 90) return 'green'
  if (daysSinceUpdate <= 180) return 'yellow'
  return 'red'
}

export function getUpdateFreshnessLabel(color: ReturnType<typeof getUpdateFreshnessColor>): string {
  if (color === 'green') return 'עודכן במהלך 90 הימים האחרונים'
  if (color === 'yellow') return 'עודכן לפני 91 עד 180 ימים'
  return 'לא עודכן במשך יותר מ-180 ימים'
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
  const seriesId = previous.seriesId ?? previous.id
  if (!previous.recurring) {
    const updated = {
      ...previous,
      ...values,
      createdAt: previous.createdAt ?? previous.date,
      amountCalculation: values.amountCalculation,
      amountExpression: values.amountExpression,
      id: previous.id,
    }
    return transactions.map((transaction) => transaction.id === previous.id ? updated : transaction)
  }

  const series = transactions.filter(
    (transaction) => transaction.id === previous.id || transaction.seriesId === seriesId,
  )
  const editedDay = Number(values.date.slice(8, 10))
  const result: Transaction[] = []

  for (const transaction of transactions) {
    if (!series.includes(transaction)) {
      result.push(transaction)
      continue
    }

    const transactionMonth = transaction.date.slice(0, 7)
    if (transactionMonth < selectedMonth && (!transaction.endMonth || transaction.endMonth >= selectedMonth)) {
      const previousMonth = monthKey(shiftMonth(month, -1))
      result.push({ ...transaction, seriesId, endMonth: previousMonth })
      result.push({
        ...values,
        id: nextId,
        seriesId,
        createdAt: transaction.createdAt ?? transaction.date,
        ...(transaction.endMonth ? { endMonth: transaction.endMonth } : {}),
      })
      continue
    }

    if (transactionMonth >= selectedMonth) {
      const transactionDate = new Date(
        Number(transactionMonth.slice(0, 4)),
        Number(transactionMonth.slice(5, 7)) - 1,
        1,
      )
      const lastDay = new Date(
        transactionDate.getFullYear(),
        transactionDate.getMonth() + 1,
        0,
      ).getDate()
      result.push({
        ...transaction,
        ...values,
        createdAt: transaction.createdAt ?? transaction.date,
        amountCalculation: values.amountCalculation,
        amountExpression: values.amountExpression,
        id: transaction.id,
        date: localDateString(
          new Date(
            transactionDate.getFullYear(),
            transactionDate.getMonth(),
            Math.min(editedDay, lastDay),
          ),
        ),
        seriesId,
        ...(transaction.endMonth ? { endMonth: transaction.endMonth } : {}),
      })
      continue
    }

    result.push({ ...transaction, seriesId })
  }

  return result
}

export function applyRecurringDeleteFromMonth(
  transactions: Transaction[],
  previous: Transaction,
  month: Date,
): Transaction[] {
  const selectedMonth = monthKey(month)
  const previousMonth = monthKey(shiftMonth(month, -1))
  const seriesId = previous.seriesId ?? previous.id

  return transactions.flatMap((transaction) => {
    if (transaction.id !== previous.id && transaction.seriesId !== seriesId) {
      return [transaction]
    }

    const transactionMonth = transaction.date.slice(0, 7)
    if (transactionMonth >= selectedMonth) {
      return []
    }

    if (!transaction.endMonth || transaction.endMonth >= selectedMonth) {
      return [{ ...transaction, seriesId, endMonth: previousMonth }]
    }

    return [{ ...transaction, seriesId }]
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNonNegativeSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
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

function isAmountCalculation(value: unknown): value is AmountCalculation {
  return (
    isRecord(value) &&
    (value.mode === 'equation' || value.mode === 'average') &&
    typeof value.input === 'string' &&
    value.input.trim().length > 0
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
    (value.amountCalculation === undefined || isAmountCalculation(value.amountCalculation)) &&
    (value.amountExpression === undefined ||
      (typeof value.amountExpression === 'string' && value.amountExpression.trim().length > 0)) &&
    (value.isInvestment === undefined || typeof value.isInvestment === 'boolean') &&
    (value.isInvestment !== true || value.type === 'expense') &&
    typeof value.category === 'string' &&
    (value.paymentMethod === undefined ||
      (value.type === 'expense' &&
        (value.paymentMethod === 'cash' || value.paymentMethod === 'credit'))) &&
    (value.seriesId === undefined ||
      (typeof value.seriesId === 'string' && value.seriesId.length > 0)) &&
    hasMainCategory === hasSubcategory &&
    (!hasMainCategory || value.type === 'expense') &&
    (!hasMainCategory ||
      (typeof value.mainCategory === 'string' &&
        value.mainCategory.length > 0 &&
        typeof value.subcategory === 'string' &&
        value.subcategory.length > 0)) &&
    typeof value.date === 'string' &&
    isValidDate(value.date) &&
    (value.createdAt === undefined ||
      (typeof value.createdAt === 'string' && isValidDate(value.createdAt))) &&
    (value.updatedAt === undefined ||
      (typeof value.updatedAt === 'string' && isValidDate(value.updatedAt))) &&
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

function isStudyFund(
  value: unknown,
): value is Omit<StudyFund, 'isActive'> & { isActive?: boolean } {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    typeof value.fundNumber === 'string' &&
    value.fundNumber.trim().length > 0 &&
    typeof value.managingBody === 'string' &&
    value.managingBody.trim().length > 0 &&
    typeof value.accountHolder === 'string' &&
    value.accountHolder.trim().length > 0 &&
    typeof value.balanceAgorot === 'number' &&
    Number.isSafeInteger(value.balanceAgorot) &&
    value.balanceAgorot >= 0 &&
    typeof value.managementFeeBasisPoints === 'number' &&
    Number.isSafeInteger(value.managementFeeBasisPoints) &&
    value.managementFeeBasisPoints >= 0 &&
    value.managementFeeBasisPoints <= 10_000 &&
    typeof value.eligibilityDate === 'string' &&
    isValidDate(value.eligibilityDate) &&
    typeof value.updatedAt === 'string' &&
    isValidDate(value.updatedAt) &&
    (value.isActive === undefined || typeof value.isActive === 'boolean')
  )
}

function isProvidentFund(value: unknown): value is ProvidentFund {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    typeof value.fundNumber === 'string' &&
    value.fundNumber.trim().length > 0 &&
    typeof value.managingBody === 'string' &&
    value.managingBody.trim().length > 0 &&
    typeof value.accountHolder === 'string' &&
    value.accountHolder.trim().length > 0 &&
    typeof value.balanceAgorot === 'number' &&
    Number.isSafeInteger(value.balanceAgorot) &&
    value.balanceAgorot >= 0 &&
    (
      value.managementFeeBasisPoints === null ||
      (
        typeof value.managementFeeBasisPoints === 'number' &&
        Number.isSafeInteger(value.managementFeeBasisPoints) &&
        value.managementFeeBasisPoints >= 0 &&
        value.managementFeeBasisPoints <= 10_000
      )
    ) &&
    (value.eligibilityDate === null || (typeof value.eligibilityDate === 'string' && isValidDate(value.eligibilityDate))) &&
    typeof value.updatedAt === 'string' &&
    isValidDate(value.updatedAt) &&
    typeof value.notes === 'string'
  )
}

function isInvestmentProvidentFund(value: unknown): value is InvestmentProvidentFund {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    typeof value.fundNumber === 'string' &&
    value.fundNumber.trim().length > 0 &&
    typeof value.managingBody === 'string' &&
    value.managingBody.trim().length > 0 &&
    typeof value.accountHolder === 'string' &&
    value.accountHolder.trim().length > 0 &&
    typeof value.balanceAgorot === 'number' &&
    Number.isSafeInteger(value.balanceAgorot) &&
    value.balanceAgorot >= 0 &&
    (
      value.monthlyDepositAgorot === null ||
      (
        typeof value.monthlyDepositAgorot === 'number' &&
        Number.isSafeInteger(value.monthlyDepositAgorot) &&
        value.monthlyDepositAgorot >= 0
      )
    ) &&
    (
      value.managementFeeBasisPoints === null ||
      (
        typeof value.managementFeeBasisPoints === 'number' &&
        Number.isSafeInteger(value.managementFeeBasisPoints) &&
        value.managementFeeBasisPoints >= 0 &&
        value.managementFeeBasisPoints <= 10_000
      )
    ) &&
    typeof value.updatedAt === 'string' &&
    isValidDate(value.updatedAt)
  )
}

type StoredPensionFund = Omit<
  PensionFund,
  'employeeBenefitsAgorot' | 'employerBenefitsAgorot' | 'severancePayAgorot'
> & (
  | {
      employeeBenefitsAgorot: number
      employerBenefitsAgorot: number
      severancePayAgorot: number
      employeeContributionAgorot?: never
      employerContributionAgorot?: never
    }
  | {
      employeeBenefitsAgorot?: undefined
      employerBenefitsAgorot?: undefined
      severancePayAgorot?: undefined
      employeeContributionAgorot: number
      employerContributionAgorot: number
    }
)

function isPensionFund(value: unknown): value is StoredPensionFund {
  if (!isRecord(value)) return false
  const hasCurrentAmounts =
    isNonNegativeSafeInteger(value.employeeBenefitsAgorot) &&
    isNonNegativeSafeInteger(value.employerBenefitsAgorot) &&
    isNonNegativeSafeInteger(value.severancePayAgorot)
  const hasLegacyAmounts =
    isNonNegativeSafeInteger(value.employeeContributionAgorot) &&
    isNonNegativeSafeInteger(value.employerContributionAgorot)

  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    typeof value.fundNumber === 'string' &&
    value.fundNumber.trim().length > 0 &&
    typeof value.managingBody === 'string' &&
    value.managingBody.trim().length > 0 &&
    typeof value.accountHolder === 'string' &&
    value.accountHolder.trim().length > 0 &&
    isNonNegativeSafeInteger(value.balanceAgorot) &&
    typeof value.managementFeeDepositBasisPoints === 'number' &&
    Number.isSafeInteger(value.managementFeeDepositBasisPoints) &&
    value.managementFeeDepositBasisPoints >= 0 &&
    value.managementFeeDepositBasisPoints <= 10_000 &&
    typeof value.managementFeeSavingsBasisPoints === 'number' &&
    Number.isSafeInteger(value.managementFeeSavingsBasisPoints) &&
    value.managementFeeSavingsBasisPoints >= 0 &&
    value.managementFeeSavingsBasisPoints <= 10_000 &&
    isNonNegativeSafeInteger(value.determiningSalaryAgorot) &&
    (hasCurrentAmounts || hasLegacyAmounts) &&
    typeof value.updatedAt === 'string' &&
    isValidDate(value.updatedAt)
  )
}

type StoredChildSavingsAccount = Omit<ChildSavingsAccount, 'managingBody'> & {
  managingBody?: string
}

function isChildSavingsAccount(value: unknown): value is StoredChildSavingsAccount {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.accountHolder === 'string' &&
    value.accountHolder.trim().length > 0 &&
    typeof value.fundNumber === 'string' &&
    value.fundNumber.trim().length > 0 &&
    (value.managingBody === undefined || typeof value.managingBody === 'string') &&
    typeof value.balanceAgorot === 'number' &&
    Number.isSafeInteger(value.balanceAgorot) &&
    value.balanceAgorot >= 0 &&
    typeof value.notes === 'string'
  )
}

function linkLegacyRecurringSegments(transactions: Transaction[]): Transaction[] {
  const legacySegments = transactions.filter((transaction) => transaction.recurring && !transaction.seriesId)
  const successors = new Map<string, string[]>()
  const predecessors = new Map<string, string[]>()

  for (const previous of legacySegments) {
    if (!previous.endMonth) continue
    const [year, month] = previous.endMonth.split('-').map(Number)
    const nextMonth = monthKey(shiftMonth(new Date(year, month - 1, 1), 1))
    for (const next of legacySegments) {
      if (
        previous.id === next.id ||
        next.date.slice(0, 7) !== nextMonth ||
        next.date.slice(8, 10) !== previous.date.slice(8, 10) ||
        next.type !== previous.type ||
        next.amount !== previous.amount ||
        next.paymentMethod !== previous.paymentMethod
      ) {
        continue
      }
      successors.set(previous.id, [...(successors.get(previous.id) ?? []), next.id])
      predecessors.set(next.id, [...(predecessors.get(next.id) ?? []), previous.id])
    }
  }

  const parent = new Map(legacySegments.map((transaction) => [transaction.id, transaction.id]))
  function find(id: string): string {
    const currentParent = parent.get(id)
    if (!currentParent || currentParent === id) return id
    const root = find(currentParent)
    parent.set(id, root)
    return root
  }
  function union(first: string, second: string) {
    const firstRoot = find(first)
    const secondRoot = find(second)
    if (firstRoot !== secondRoot) parent.set(secondRoot, firstRoot)
  }

  for (const [previousId, nextIds] of successors) {
    if (nextIds.length !== 1) continue
    const [nextId] = nextIds
    if (predecessors.get(nextId)?.length === 1) union(previousId, nextId)
  }

  const components = new Map<string, Transaction[]>()
  for (const transaction of legacySegments) {
    const root = find(transaction.id)
    components.set(root, [...(components.get(root) ?? []), transaction])
  }
  const seriesByTransactionId = new Map<string, string>()
  for (const segments of components.values()) {
    if (segments.length < 2) continue
    const first = [...segments].sort(
      (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
    )[0]
    for (const segment of segments) seriesByTransactionId.set(segment.id, first.id)
  }

  return transactions.map((transaction) => {
    const seriesId = seriesByTransactionId.get(transaction.id)
    return seriesId ? { ...transaction, seriesId } : transaction
  })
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
  const rawStudyFunds = value.studyFunds === undefined ? [] : value.studyFunds
  if (!Array.isArray(rawStudyFunds) || !rawStudyFunds.every(isStudyFund)) {
    throw new Error('קובץ הגיבוי מכיל קרנות השתלמות לא תקינות.')
  }
  if (new Set(rawStudyFunds.map((fund) => fund.id)).size !== rawStudyFunds.length) {
    throw new Error('קובץ הגיבוי מכיל מזהי קרנות השתלמות כפולים.')
  }
  const hasActiveFlags = rawStudyFunds.some((fund) => isRecord(fund) && typeof fund.isActive === 'boolean')
  let legacyActiveStudyFundId: string | null | undefined
  if (value.activeStudyFundId === undefined) {
    legacyActiveStudyFundId = undefined
  } else if (value.activeStudyFundId === null || typeof value.activeStudyFundId === 'string') {
    legacyActiveStudyFundId = value.activeStudyFundId
  } else {
    throw new Error('קובץ הגיבוי אינו מכיל קרן פעילה תקינה.')
  }
  if (
    typeof legacyActiveStudyFundId === 'string' &&
    !rawStudyFunds.some((fund) => fund.id === legacyActiveStudyFundId)
  ) {
    throw new Error('קובץ הגיבוי אינו מכיל קרן פעילה תקינה.')
  }
  const studyFunds: StudyFund[] = rawStudyFunds.map((fund, index) => {
    const storedActiveFlag = isRecord(fund) ? fund.isActive : undefined
    const isActive = typeof storedActiveFlag === 'boolean'
      ? storedActiveFlag
      : hasActiveFlags
        ? false
        : legacyActiveStudyFundId === undefined
          ? index === 0
          : fund.id === legacyActiveStudyFundId
    return { ...fund, isActive }
  })
  const activeOwners = new Set<string>()
  for (const fund of studyFunds) {
    if (!fund.isActive) continue
    const ownerKey = normalizeAccountHolder(fund.accountHolder)
    if (activeOwners.has(ownerKey)) {
      throw new Error('קובץ הגיבוי מכיל יותר מקרן פעילה אחת לאותו בעל חשבון.')
    }
    activeOwners.add(ownerKey)
  }
  const rawPensionFunds = value.pensionFunds === undefined ? [] : value.pensionFunds
  if (!Array.isArray(rawPensionFunds) || !rawPensionFunds.every(isPensionFund)) {
    throw new Error('קובץ הגיבוי מכיל קרנות פנסיה לא תקינות.')
  }
  if (new Set(rawPensionFunds.map((fund) => fund.id)).size !== rawPensionFunds.length) {
    throw new Error('קובץ הגיבוי מכיל מזהי קרנות פנסיה כפולים.')
  }
  const pensionFunds: PensionFund[] = rawPensionFunds.map((fund) => {
    const contributionAmounts = typeof fund.employeeBenefitsAgorot === 'number'
      ? {
          employeeBenefitsAgorot: fund.employeeBenefitsAgorot,
          employerBenefitsAgorot: fund.employerBenefitsAgorot,
          severancePayAgorot: fund.severancePayAgorot,
        }
      : {
          employeeBenefitsAgorot: fund.employeeContributionAgorot,
          employerBenefitsAgorot: fund.employerContributionAgorot,
          severancePayAgorot: 0,
        }
    return {
      id: fund.id,
      name: fund.name,
      fundNumber: fund.fundNumber,
      managingBody: fund.managingBody,
      accountHolder: fund.accountHolder,
      balanceAgorot: fund.balanceAgorot,
      managementFeeDepositBasisPoints: fund.managementFeeDepositBasisPoints,
      managementFeeSavingsBasisPoints: fund.managementFeeSavingsBasisPoints,
      determiningSalaryAgorot: fund.determiningSalaryAgorot,
      ...contributionAmounts,
      updatedAt: fund.updatedAt,
    }
  })
  const providentFunds = value.providentFunds === undefined ? [] : value.providentFunds
  if (!Array.isArray(providentFunds) || !providentFunds.every(isProvidentFund)) {
    throw new Error('קובץ הגיבוי מכיל קופות גמל לא תקינות.')
  }
  if (new Set(providentFunds.map((fund) => fund.id)).size !== providentFunds.length) {
    throw new Error('קובץ הגיבוי מכיל מזהי קופות גמל כפולים.')
  }
  const investmentProvidentFunds = value.investmentProvidentFunds === undefined
    ? []
    : value.investmentProvidentFunds
  if (
    !Array.isArray(investmentProvidentFunds) ||
    !investmentProvidentFunds.every(isInvestmentProvidentFund)
  ) {
    throw new Error('קובץ הגיבוי מכיל קופות גמל להשקעה לא תקינות.')
  }
  if (new Set(investmentProvidentFunds.map((fund) => fund.id)).size !== investmentProvidentFunds.length) {
    throw new Error('קובץ הגיבוי מכיל מזהי קופות גמל להשקעה כפולים.')
  }
  const rawChildSavingsAccounts = value.childSavingsAccounts === undefined
    ? []
    : value.childSavingsAccounts
  if (
    !Array.isArray(rawChildSavingsAccounts) ||
    !rawChildSavingsAccounts.every(isChildSavingsAccount)
  ) {
    throw new Error('קובץ הגיבוי מכיל חשבונות חיסכון לכל ילד לא תקינים.')
  }
  if (
    new Set(rawChildSavingsAccounts.map((account) => account.id)).size !==
    rawChildSavingsAccounts.length
  ) {
    throw new Error('קובץ הגיבוי מכיל מזהי חיסכון לכל ילד כפולים.')
  }
  const childSavingsAccounts: ChildSavingsAccount[] = rawChildSavingsAccounts.map((account) => ({
    ...account,
    managingBody: account.managingBody ?? '',
  }))

  const transactions = value.transactions.map((transaction) => {
    let current = transaction
    if (transaction.amountExpression) {
      const { amountExpression, ...withoutLegacyExpression } = transaction
      current = withoutLegacyExpression.amountCalculation
        ? withoutLegacyExpression
        : {
            ...withoutLegacyExpression,
            amountCalculation: { mode: 'equation' as const, input: amountExpression },
          }
    }

    const subcategory = current.subcategory ?? current.category
    const isLegacyChildSavingsInvestment = current.type === 'expense' && (
      CHILD_SAVINGS_GROUP_NAMES.has(current.mainCategory ?? '') ||
      (!current.mainCategory && CHILD_SAVINGS_SUBCATEGORIES.has(subcategory))
    )
    return current.isInvestment === undefined && isLegacyChildSavingsInvestment
      ? { ...current, isInvestment: true }
      : current
  })

  const linkedTransactions = linkLegacyRecurringSegments(transactions)
  const recurringCreationDates = new Map<string, string>()
  const recurringSeriesIds = new Set<string>()
  for (const transaction of linkedTransactions) {
    if (!transaction.recurring) continue
    const seriesId = transaction.seriesId ?? transaction.id
    recurringSeriesIds.add(seriesId)
    const earliestDate = recurringCreationDates.get(seriesId)
    if (!earliestDate || transaction.date < earliestDate) {
      recurringCreationDates.set(seriesId, transaction.date)
    }
  }

  const normalizedTransactions = linkedTransactions.map((transaction) => {
    if (!transaction.recurring) {
      return {
        ...transaction,
        createdAt: transaction.createdAt ?? transaction.date,
      }
    }
    const seriesId = transaction.seriesId ?? transaction.id
    if (!recurringSeriesIds.has(seriesId)) return transaction
    const hasLegacyUpdatedAt = !transaction.updatedAt
    const creationDate = transaction.createdAt
      ?? recurringCreationDates.get(seriesId)
      ?? transaction.date
    return {
      ...transaction,
      createdAt: creationDate,
      ...(hasLegacyUpdatedAt ? { updatedAt: creationDate } : {}),
    }
  })

  return {
    transactions: normalizedTransactions,
    budgets: value.budgets,
    customCategories: { income, expense },
    customExpenseCategories,
    studyFunds,
    pensionFunds,
    providentFunds,
    investmentProvidentFunds,
    childSavingsAccounts,
  }
}

export function loadAppData(): { data: AppData; error: string | null } {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return { data: EMPTY_DATA, error: null }
    return { data: validateAppData(JSON.parse(saved)), error: null }
  } catch (error) {
    return {
      data: EMPTY_DATA,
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
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function csvCell(value: string): string {
  const safeValue = /^[=+\-@]/.test(value) ? `'${value}` : value
  return `"${safeValue.replaceAll('"', '""')}"`
}

export function transactionsToCsv(transactions: Transaction[]): string {
  const header = ['תאריך', 'נוצר בתאריך', 'עודכן בתאריך', 'סוג', 'סכום בש"ח', 'קטגוריה', 'סיווג', 'אמצעי תשלום', 'תיאור', 'חוזר מדי חודש']
  const rows = transactions.map((transaction) => [
    transaction.date,
    transaction.createdAt ?? transaction.date,
    transaction.updatedAt ?? transaction.createdAt ?? transaction.date,
    transaction.type === 'income' ? 'הכנסה' : 'הוצאה',
    (transaction.amount / 100).toFixed(2),
    transactionCategoryLabel(transaction),
    transaction.type === 'expense' ? transaction.isInvestment ? 'השקעה' : 'הוצאה שוטפת' : '',
    transaction.paymentMethod === 'cash' ? 'מזומן' : transaction.paymentMethod === 'credit' ? 'אשראי' : '',
    transaction.description,
    transaction.recurring ? 'כן' : 'לא',
  ])
  return `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')}`
}
