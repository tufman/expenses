export type TransactionType = 'income' | 'expense'
export type ExpensePaymentMethod = 'cash' | 'credit'

export interface ExpenseCategoryGroup {
  name: string
  subcategories: string[]
}

export interface CategoryOption {
  value: string
  label: string
}

export interface AmountCalculation {
  mode: 'equation' | 'average'
  input: string
}

export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  amountCalculation?: AmountCalculation
  /** Legacy field migrated to amountCalculation when loading saved data. */
  amountExpression?: string
  isInvestment?: boolean
  category: string
  mainCategory?: string
  subcategory?: string
  paymentMethod?: ExpensePaymentMethod
  date: string
  createdAt?: string
  updatedAt?: string
  description: string
  recurring: boolean
  seriesId?: string
  endMonth?: string | null
}

export interface Budget {
  id: string
  month: string
  category: string | null
  limit: number
}

export interface StudyFund {
  id: string
  name: string
  fundNumber: string
  managingBody: string
  accountHolder: string
  balanceAgorot: number
  managementFeeBasisPoints: number
  eligibilityDate: string
  updatedAt: string
}

export type StudyFundInput = Omit<StudyFund, 'id' | 'updatedAt'>

export interface AppData {
  transactions: Transaction[]
  customCategories: Record<TransactionType, string[]>
  customExpenseCategories: ExpenseCategoryGroup[]
  budgets: Budget[]
  studyFunds: StudyFund[]
  activeStudyFundId: string | null
}

export interface DisplayTransaction extends Transaction {
  occurrenceMonth: string
}
