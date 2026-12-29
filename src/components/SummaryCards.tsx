import type { ReactNode } from 'react'
import { formatMoney } from '../data'
import { ExpenseSymbol, Icon, IncomeSymbol, SavingsSymbol } from './Icons'

interface SummaryCardsProps {
  income: number
  expenses: number
  investments: number
  balance: number
  savingsRate: number
  incomeCount: number
  expenseCount: number
  investmentCount: number
}

export default function SummaryCards({
  income,
  expenses,
  investments,
  balance,
  savingsRate,
  incomeCount,
  expenseCount,
  investmentCount,
}: SummaryCardsProps) {
  return (
    <section className="kpi-grid" aria-label="סיכום חודשי">
      <KpiCard
        label="הכנסות החודש"
        amount={income}
        note={`${incomeCount} תנועות`}
        tone="income"
        icon={<IncomeSymbol />}
      />
      <KpiCard
        label="הוצאות החודש"
        amount={expenses}
        note={`${expenseCount} תנועות`}
        tone="expense"
        icon={<ExpenseSymbol />}
      />
      <KpiCard
        label="השקעות החודש"
        amount={investments}
        note={`${investmentCount} תנועות`}
        tone="investment"
        icon={<SavingsSymbol />}
      />
      <KpiCard
        label="יתרה נטו"
        amount={balance}
        note={balance >= 0 ? 'נשארו לכם החודש' : 'ההוצאות וההשקעות גבוהות מההכנסות'}
        tone={balance >= 0 ? 'balance' : 'expense'}
        icon={<Icon name="wallet" size={19} />}
      />
      <KpiCard
        label="אחוז חיסכון"
        amount={null}
        value={`${Math.round(savingsRate)}%`}
        note={income > 0 ? 'מההכנסה שנשאר פנוי אחרי הוצאות והשקעות' : 'הוסיפו הכנסה לחישוב'}
        tone="saving"
        icon={<SavingsSymbol />}
      />
    </section>
  )
}

function KpiCard({
  label,
  amount,
  value,
  note,
  tone,
  icon,
}: {
  label: string
  amount: number | null
  value?: string
  note: string
  tone: 'income' | 'expense' | 'balance' | 'saving' | 'investment'
  icon: ReactNode
}) {
  return (
    <article className={`kpi-card kpi-${tone}`}>
      <div className="kpi-top">
        <span className="kpi-icon">{icon}</span>
        <span className="kpi-label">{label}</span>
      </div>
      <strong className="kpi-value">{amount === null ? value : formatMoney(amount)}</strong>
      <span className="kpi-note">{note}</span>
    </article>
  )
}
