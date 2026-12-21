import { useMemo, useState } from 'react'
import type { CategoryOption, DisplayTransaction, Transaction, TransactionType } from '../types'
import {
  downloadFile,
  formatDate,
  formatMoney,
  monthKey,
  monthLabel,
  transactionCategoryKey,
  transactionCategoryLabel,
  transactionsToCsv,
} from '../data'
import { ExpenseSymbol, Icon, IncomeSymbol, ReceiptSymbol } from './Icons'

type SortOrder = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'

interface TransactionsPanelProps {
  transactions: DisplayTransaction[]
  allTransactions: Transaction[]
  categories: CategoryOption[]
  selectedMonth: Date
  onCreate: () => void
  onEdit: (transaction: DisplayTransaction) => void
  onDelete: (transaction: DisplayTransaction) => void
  onClearSamples: () => void
  onRestoreSamples: () => void
}

export default function TransactionsPanel({
  transactions,
  allTransactions,
  categories,
  selectedMonth,
  onCreate,
  onEdit,
  onDelete,
  onClearSamples,
  onRestoreSamples,
}: TransactionsPanelProps) {
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [searchText, setSearchText] = useState('')
  const [sortBy, setSortBy] = useState<SortOrder>('date-desc')

  const visibleTransactions = useMemo(() => {
    const filtered = transactions.filter((transaction) => {
      const matchesType = filterType === 'all' || transaction.type === filterType
      const categoryLabel = transactionCategoryLabel(transaction)
      const matchesCategory = filterCategory === 'all' || transactionCategoryKey(transaction) === filterCategory
      const query = searchText.trim().toLocaleLowerCase('he')
      const matchesSearch =
        !query ||
        transaction.description.toLocaleLowerCase('he').includes(query) ||
        categoryLabel.toLocaleLowerCase('he').includes(query)
      return matchesType && matchesCategory && matchesSearch
    })
    return filtered.sort((first, second) => {
      if (sortBy.startsWith('date')) {
        const order = first.date.localeCompare(second.date)
        return sortBy === 'date-desc' ? -order : order
      }
      const order = first.amount - second.amount
      return sortBy === 'amount-desc' ? -order : order
    })
  }, [filterCategory, filterType, searchText, sortBy, transactions])

  const hasSampleData = allTransactions.some((transaction) => transaction.id.startsWith('sample-'))

  function clearFilters() {
    setFilterType('all')
    setFilterCategory('all')
    setSearchText('')
  }

  return (
    <section className="panel transactions-panel">
      <div className="transactions-heading">
        <div className="panel-heading">
          <div>
            <h2>התנועות שלכם</h2>
            <p>{visibleTransactions.length} תנועות בחודש {monthLabel(selectedMonth)}</p>
          </div>
          <span className="panel-icon"><ReceiptSymbol /></span>
        </div>
        <div className="transaction-actions">
          <button
            className="button button-quiet"
            type="button"
            onClick={() =>
              downloadFile(
                `transactions-${monthKey(selectedMonth)}.csv`,
                transactionsToCsv(allTransactions),
                'text/csv;charset=utf-8',
              )
            }
          >
            <Icon name="download" size={17} />
            ייצוא CSV
          </button>
          {hasSampleData ? (
            <button className="button button-quiet danger-quiet" type="button" onClick={onClearSamples}>
              <Icon name="trash" size={16} />
              ניקוי דוגמאות
            </button>
          ) : (
            <button className="button button-quiet" type="button" onClick={onRestoreSamples}>
              <Icon name="wallet" size={16} />
              טען דוגמאות
            </button>
          )}
          <button className="button button-primary" type="button" onClick={onCreate}>
            <Icon name="plus" size={18} />
            תנועה חדשה
          </button>
        </div>
      </div>

      <div className="filters-row">
        <label className="search-field">
          <Icon name="search" size={18} />
          <input
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="חיפוש בתיאור או בקטגוריה..."
            aria-label="חיפוש תנועות"
          />
        </label>
        <label className="filter-select">
          <Icon name="filter" size={17} />
          <select
            value={filterType}
            onChange={(event) => setFilterType(event.target.value as 'all' | TransactionType)}
            aria-label="סינון לפי סוג תנועה"
          >
            <option value="all">כל התנועות</option>
            <option value="income">הכנסות</option>
            <option value="expense">הוצאות</option>
          </select>
          <Icon name="chevron-down" size={15} />
        </label>
        <label className="filter-select">
          <select
            value={filterCategory}
            onChange={(event) => setFilterCategory(event.target.value)}
            aria-label="סינון לפי קטגוריה"
          >
            <option value="all">כל הקטגוריות</option>
            {categories.map((category) => <option value={category.value} key={category.value}>{category.label}</option>)}
          </select>
          <Icon name="chevron-down" size={15} />
        </label>
        <label className="filter-select sort-select">
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value as SortOrder)} aria-label="מיון תנועות">
            <option value="date-desc">תאריך: מהחדש לישן</option>
            <option value="date-asc">תאריך: מהישן לחדש</option>
            <option value="amount-desc">סכום: מהגבוה לנמוך</option>
            <option value="amount-asc">סכום: מהנמוך לגבוה</option>
          </select>
          <Icon name="chevron-down" size={15} />
        </label>
      </div>

      {visibleTransactions.length ? (
        <div className="table-scroll">
          <table className="transaction-table">
            <thead>
              <tr>
                <th>תיאור</th>
                <th>קטגוריה</th>
                <th>תאריך</th>
                <th>סוג</th>
                <th className="amount-heading">סכום</th>
                <th><span className="visually-hidden">פעולות</span></th>
              </tr>
            </thead>
            <tbody>
              {visibleTransactions.map((transaction) => (
                <TransactionRow
                  key={`${transaction.id}-${transaction.occurrenceMonth}`}
                  transaction={transaction}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-transactions">
          <span className="empty-icon"><Icon name="wallet" size={24} /></span>
          <strong>{transactions.length ? 'לא נמצאו תנועות מתאימות' : 'עדיין אין תנועות בחודש הזה'}</strong>
          <p>{transactions.length ? 'נסו לשנות את הסינון או את מילות החיפוש.' : 'הוסיפו את ההכנסה או ההוצאה הראשונה שלכם.'}</p>
          {!transactions.length && (
            <button className="button button-secondary" type="button" onClick={onCreate}>
              <Icon name="plus" size={17} />
              הוספת תנועה
            </button>
          )}
        </div>
      )}

      <div className="transaction-footer">
        <button className="text-button" type="button" onClick={clearFilters}>ניקוי סינון</button>
        <span>מוצגות {visibleTransactions.length} מתוך {transactions.length} תנועות</span>
      </div>
    </section>
  )
}

function TransactionRow({
  transaction,
  onEdit,
  onDelete,
}: {
  transaction: DisplayTransaction
  onEdit: (transaction: DisplayTransaction) => void
  onDelete: (transaction: DisplayTransaction) => void
}) {
  return (
    <tr>
      <td>
        <div className="transaction-description">
          <span className={`transaction-type-icon ${transaction.type}`}>
            {transaction.type === 'income' ? <IncomeSymbol /> : <ExpenseSymbol />}
          </span>
          <div>
            <strong>{transaction.description || transactionCategoryLabel(transaction)}</strong>
            {transaction.recurring && <small className="recurring-label">חודשי</small>}
          </div>
        </div>
      </td>
      <td>
        <div className="transaction-category-cell">
          <span className="category-pill">{transactionCategoryLabel(transaction)}</span>
          {transaction.paymentMethod && (
            <small className="payment-method-label">
              {transaction.paymentMethod === 'cash' ? 'מזומן' : 'אשראי'}
            </small>
          )}
        </div>
      </td>
      <td className="transaction-date">{formatDate(transaction.date)}</td>
      <td>
        <span className={`type-label ${transaction.type}`}>
          <i />
          {transaction.type === 'income' ? 'הכנסה' : 'הוצאה'}
        </span>
      </td>
      <td className={`transaction-amount ${transaction.type}`}>
        {transaction.type === 'income' ? '+' : '−'}{formatMoney(transaction.amount)}
      </td>
      <td>
        <div className="row-actions">
          <button className="icon-button row-action" type="button" onClick={() => onEdit(transaction)} aria-label="עריכת תנועה">
            <Icon name="edit" size={16} />
          </button>
          <button className="icon-button row-action delete-action" type="button" onClick={() => onDelete(transaction)} aria-label="מחיקת תנועה">
            <Icon name="trash" size={16} />
          </button>
        </div>
      </td>
    </tr>
  )
}
