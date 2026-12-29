import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Budget, CategoryOption, DisplayTransaction } from '../types'
import { formatMoney, transactionCategoryKey } from '../data'
import { Icon } from './Icons'

interface BudgetPanelProps {
  budgets: Budget[]
  transactions: DisplayTransaction[]
  categories: CategoryOption[]
  onSave: (category: string | null, limit: number) => void
  onRemove: (id: string) => void
  onError: (message: string) => void
}

export default function BudgetPanel({
  budgets,
  transactions,
  categories,
  onSave,
  onRemove,
  onError,
}: BudgetPanelProps) {
  const [category, setCategory] = useState('__overall__')
  const [amount, setAmount] = useState('')
  const [expanded, setExpanded] = useState(false)

  function submitBudget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = Number(amount)
    const limit = Math.round(value * 100)
    if (!Number.isFinite(value) || limit <= 0 || !Number.isSafeInteger(limit)) {
      onError('יש להזין יעד תקציב חיובי ותקין.')
      return
    }

    onSave(category === '__overall__' ? null : category, limit)
    setAmount('')
  }

  return (
    <section className={`panel budget-panel ${expanded ? 'budget-panel-expanded' : 'budget-panel-collapsed'}`}>
      <div className="panel-heading budget-heading">
        <div>
          <h2>יעדי תקציב</h2>
          <p>שומרים על מסגרת ההוצאות החודשית</p>
        </div>
        <div className="budget-heading-actions">
          <label className="budget-toggle">
            <input
              type="checkbox"
              checked={expanded}
              onChange={(event) => setExpanded(event.target.checked)}
              aria-controls="budget-panel-content"
              aria-expanded={expanded}
            />
            <span>הצגת יעדי תקציב</span>
          </label>
          <span className="panel-icon"><Icon name="wallet" size={17} /></span>
        </div>
      </div>
      <div id="budget-panel-content" hidden={!expanded}>
        <form className="budget-form" onSubmit={submitBudget}>
          <label>
            <span>יעד עבור</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="__overall__">כל ההוצאות</option>
              {categories.map((categoryOption) => (
                <option value={categoryOption.value} key={categoryOption.value}>{categoryOption.label}</option>
              ))}
            </select>
          </label>
          <label>
            <span>תקרת הוצאה חודשית</span>
            <div className="currency-input">
              <span>₪</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="למשל 8000"
                required
              />
            </div>
          </label>
          <button className="button button-secondary budget-submit" type="submit">
            <Icon name="plus" size={17} />
            שמירת יעד
          </button>
        </form>
        {budgets.length ? (
          <div className="budget-list">
            {budgets.map((budget) => (
              <BudgetProgress
                key={budget.id}
                budget={budget}
                transactions={transactions}
                categories={categories}
                onRemove={onRemove}
              />
            ))}
          </div>
        ) : (
          <div className="budget-empty">
            <span>עוד אין יעדים לחודש הזה.</span>
            <span>הגדירו תקרה ותוכלו לעקוב אחרי ההתקדמות.</span>
          </div>
        )}
      </div>
    </section>
  )
}

function BudgetProgress({
  budget,
  transactions,
  categories,
  onRemove,
}: {
  budget: Budget
  transactions: DisplayTransaction[]
  categories: CategoryOption[]
  onRemove: (id: string) => void
}) {
  const spent = transactions.reduce(
    (sum, transaction) =>
      transaction.type === 'expense' &&
      !transaction.isInvestment &&
      (budget.category === null || transactionCategoryKey(transaction) === budget.category)
        ? sum + transaction.amount
        : sum,
    0,
  )
  const percentage = Math.round((spent / budget.limit) * 100)
  const progress = Math.min(percentage, 100)
  const warning = progress >= 100 ? 'over' : progress >= 80 ? 'near' : 'safe'
  const categoryLabel = budget.category === null
    ? 'כל ההוצאות'
    : categories.find((categoryOption) => categoryOption.value === budget.category)?.label ?? budget.category

  return (
    <div className="budget-item">
      <div className="budget-item-top">
        <div>
          <strong>{categoryLabel}</strong>
          <span>{formatMoney(spent)} מתוך {formatMoney(budget.limit)}</span>
        </div>
        <div className="budget-item-end">
          <strong className={`budget-percent ${warning}`}>{percentage}%</strong>
          <button
            className="icon-button budget-delete"
            type="button"
            onClick={() => onRemove(budget.id)}
            aria-label="הסרת יעד התקציב"
          >
            <Icon name="trash" size={16} />
          </button>
        </div>
      </div>
      <div
        className={`progress-track ${warning}`}
        role="progressbar"
        aria-label={`ניצול תקציב ${categoryLabel}`}
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: `${progress}%` }} />
      </div>
      {warning !== 'safe' && (
        <p className={`budget-warning ${warning}`}>
          {warning === 'over' ? 'עברתם את מסגרת התקציב' : 'מתקרבים לתקרת התקציב'}
        </p>
      )}
    </div>
  )
}
