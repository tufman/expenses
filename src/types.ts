export type TransactionType = 'income' | 'expense'

export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  category: string
  date: string
  description: string
  recurring: boolean
  endMonth?: string | null
}

export interface Budget {
  id: string
  month: string
  category: string | null
  limit: number
}

export interface AppData {
  transactions: Transaction[]
  customCategories: Record<TransactionType, string[]>
  budgets: Budget[]
}

export interface DisplayTransaction extends Transaction {
  occurrenceMonth: string
}
