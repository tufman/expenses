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
  isActive: boolean
}

export type StudyFundInput = Omit<StudyFund, 'id' | 'updatedAt'>

export interface ProvidentFund {
  id: string
  name: string
  fundNumber: string
  managingBody: string
  accountHolder: string
  balanceAgorot: number
  managementFeeBasisPoints: number | null
  eligibilityDate: string | null
  updatedAt: string
  notes: string
}

export type ProvidentFundInput = Omit<ProvidentFund, 'id' | 'updatedAt'>

export interface InvestmentProvidentFund {
  id: string
  name: string
  fundNumber: string
  managingBody: string
  accountHolder: string
  balanceAgorot: number
  monthlyDepositAgorot: number | null
  managementFeeBasisPoints: number | null
  updatedAt: string
}

export type InvestmentProvidentFundInput = Omit<InvestmentProvidentFund, 'id' | 'updatedAt'>

export interface ChildSavingsAccount {
  id: string
  accountHolder: string
  fundNumber: string
  managingBody: string
  balanceAgorot: number
  notes: string
}

export type ChildSavingsAccountInput = Omit<ChildSavingsAccount, 'id'>

export interface PensionFund {
  id: string
  name: string
  fundNumber: string
  managingBody: string
  accountHolder: string
  balanceAgorot: number
  managementFeeDepositBasisPoints: number
  managementFeeSavingsBasisPoints: number
  determiningSalaryAgorot: number
  employeeBenefitsAgorot: number
  employerBenefitsAgorot: number
  severancePayAgorot: number
  updatedAt: string
}

export type PensionFundInput = Omit<PensionFund, 'id' | 'updatedAt'>

export type PensionProductKind =
  | 'studyFund'
  | 'providentFund'
  | 'investmentProvidentFund'
  | 'pensionFund'
  | 'childSavings'

export type PensionProductRecord =
  | { kind: 'studyFund'; fund: StudyFund }
  | { kind: 'providentFund'; fund: ProvidentFund }
  | { kind: 'investmentProvidentFund'; fund: InvestmentProvidentFund }
  | { kind: 'pensionFund'; fund: PensionFund }
  | { kind: 'childSavings'; fund: ChildSavingsAccount }

export type PensionProductSubmission =
  | { kind: 'studyFund'; values: StudyFundInput; existingFund: StudyFund | null }
  | { kind: 'providentFund'; values: ProvidentFundInput; existingFund: ProvidentFund | null }
  | {
      kind: 'investmentProvidentFund'
      values: InvestmentProvidentFundInput
      existingFund: InvestmentProvidentFund | null
    }
  | {
      kind: 'pensionFund'
      values: PensionFundInput
      existingFund: PensionFund | null
    }
  | {
      kind: 'childSavings'
      values: ChildSavingsAccountInput
      existingFund: ChildSavingsAccount | null
    }

export interface AppData {
  transactions: Transaction[]
  customCategories: Record<TransactionType, string[]>
  customExpenseCategories: ExpenseCategoryGroup[]
  budgets: Budget[]
  studyFunds: StudyFund[]
  pensionFunds: PensionFund[]
  providentFunds: ProvidentFund[]
  investmentProvidentFunds: InvestmentProvidentFund[]
  childSavingsAccounts: ChildSavingsAccount[]
}

export interface DisplayTransaction extends Transaction {
  occurrenceMonth: string
}
