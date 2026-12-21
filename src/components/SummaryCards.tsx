import type { ReactNode } from 'react'
import { formatMoney } from '../data'
import { ExpenseSymbol, Icon, IncomeSymbol, SavingsSymbol } from './Icons'

interface SummaryCardsProps {
  income: number
  expenses: number
  balance: number
  savingsRate: number
  incomeCount: number
  expenseCount: number
}

export default function SummaryCards({
  income,
  expenses,
  balance,
  savingsRate,
  incomeCount,
  expenseCount,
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
        label="יתרה נטו"
        amount={balance}
        note={balance >= 0 ? 'נשארו לכם החודש' : 'ההוצאות גבוהות מההכנסות'}
        tone={balance >= 0 ? 'balance' : 'expense'}
        icon={<Icon name="wallet" size={19} />}
      />
      <KpiCard
        label="אחוז חיסכון"
        amount={null}
        value={`${Math.round(savingsRate)}%`}
        note={income > 0 ? 'מההכנסה החודשית' : 'הוסיפו הכנסה לחישוב'}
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
  tone: 'income' | 'expense' | 'balance' | 'saving'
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
