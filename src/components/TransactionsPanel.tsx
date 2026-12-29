import { Fragment, useMemo, useState } from 'react'
import type { DisplayTransaction, ExpenseCategoryGroup, Transaction, TransactionType } from '../types'
import {
  downloadFile,
  expenseCategoryKey,
  formatDate,
  formatMoney,
  getUpdateFreshnessColor,
  monthKey,
  monthLabel,
  transactionCategoryLabel,
  transactionsToCsv,
} from '../data'
import { ExpenseSymbol, Icon, IncomeSymbol, ReceiptSymbol } from './Icons'

type SortOrder = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'
const ALL_CATEGORIES = 'all'
const INCOME_CATEGORY = '__income__'
type FreshnessColor = ReturnType<typeof getUpdateFreshnessColor>

function getGroupFreshnessColor(transactions: DisplayTransaction[]): FreshnessColor {
  const colors = transactions.map((transaction) =>
    getUpdateFreshnessColor(transaction.updatedAt ?? transaction.createdAt ?? transaction.date),
  )
  if (colors.includes('red')) return 'red'
  if (colors.every((color) => color === 'green')) return 'green'
  return 'yellow'
}

function getFreshnessLabel(color: FreshnessColor): string {
  if (color === 'green') return 'עודכן במהלך 90 הימים האחרונים'
  if (color === 'yellow') return 'עודכן לפני 91 עד 180 ימים'
  return 'לא עודכן במשך יותר מ-180 ימים'
}

function getGroupFreshnessLabel(color: FreshnessColor): string {
  if (color === 'green') return 'כל התנועות בקטגוריה עודכנו במהלך 90 הימים האחרונים'
  if (color === 'yellow') {
    return 'יש בקטגוריה תנועות שלא עודכנו ב-90 הימים האחרונים, ואין תנועות שלא עודכנו מעל 180 ימים'
  }
  return 'יש בקטגוריה תנועה שלא עודכנה במשך יותר מ-180 ימים'
}

interface TransactionsPanelProps {
  transactions: DisplayTransaction[]
  allTransactions: Transaction[]
  expenseCategories: ExpenseCategoryGroup[]
  legacyExpenseCategories: string[]
  incomeCategories: string[]
  selectedMonth: Date
  onCreate: () => void
  onEdit: (transaction: DisplayTransaction) => void
  onDelete: (transaction: DisplayTransaction) => void
  onMarkUpdated: (transaction: DisplayTransaction) => void
}

export default function TransactionsPanel({
  transactions,
  allTransactions,
  expenseCategories,
  legacyExpenseCategories,
  incomeCategories,
  selectedMonth,
  onCreate,
  onEdit,
  onDelete,
  onMarkUpdated,
}: TransactionsPanelProps) {
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all')
  const [filterMainCategory, setFilterMainCategory] = useState(ALL_CATEGORIES)
  const [filterSubcategory, setFilterSubcategory] = useState(ALL_CATEGORIES)
  const [searchText, setSearchText] = useState('')
  const [sortBy, setSortBy] = useState<SortOrder>('date-desc')
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set())

  const expenseGroups = useMemo(() => {
    const groups = new Map(expenseCategories.map((group) => [group.name, [...group.subcategories]]))
    for (const category of legacyExpenseCategories) {
      const subcategories = groups.get(category) ?? []
      if (!subcategories.includes(category)) subcategories.push(category)
      groups.set(category, subcategories)
    }
    return [...groups.entries()].map(([name, subcategories]) => ({ name, subcategories }))
  }, [expenseCategories, legacyExpenseCategories])

  const subcategoryOptions = useMemo(() => {
    const selectedExpenseGroups = filterMainCategory === ALL_CATEGORIES
      ? expenseGroups
      : expenseGroups.filter((group) => group.name === filterMainCategory)
    const expenseOptions = selectedExpenseGroups.flatMap((group) =>
      group.subcategories.map((subcategory) => ({
        value: expenseCategoryKey(group.name, subcategory),
        label: `${group.name} · ${subcategory}`,
      })),
    )
    const includeIncome = filterMainCategory === ALL_CATEGORIES || filterMainCategory === INCOME_CATEGORY
    const incomeOptions = includeIncome
      ? incomeCategories.map((category) => ({
          value: JSON.stringify(['income', category]),
          label: `הכנסות · ${category}`,
        }))
      : []
    return [...incomeOptions, ...expenseOptions]
  }, [expenseGroups, filterMainCategory, incomeCategories])

  const visibleTransactions = useMemo(() => transactions.filter((transaction) => {
      const matchesType = filterType === 'all' || transaction.type === filterType
      const mainCategory = transaction.type === 'income'
        ? INCOME_CATEGORY
        : transaction.mainCategory ?? transaction.category
      const subcategoryKey = transaction.type === 'income'
        ? JSON.stringify(['income', transaction.category])
        : expenseCategoryKey(mainCategory, transaction.subcategory ?? transaction.category)
      const matchesMainCategory =
        filterMainCategory === ALL_CATEGORIES || mainCategory === filterMainCategory
      const matchesSubcategory =
        filterSubcategory === ALL_CATEGORIES || subcategoryKey === filterSubcategory
      const categoryLabel = transactionCategoryLabel(transaction)
      const query = searchText.trim().toLocaleLowerCase('he')
      const matchesSearch =
        !query ||
        transaction.description.toLocaleLowerCase('he').includes(query) ||
        categoryLabel.toLocaleLowerCase('he').includes(query)
      return matchesType && matchesMainCategory && matchesSubcategory && matchesSearch
    }), [filterMainCategory, filterSubcategory, filterType, searchText, transactions])

  const transactionGroups = useMemo(() => {
    const compare = (first: DisplayTransaction, second: DisplayTransaction) => {
      if (sortBy.startsWith('date')) {
        const order = first.date.localeCompare(second.date)
        return sortBy === 'date-desc' ? -order : order
      }
      const order = first.amount - second.amount
      return sortBy === 'amount-desc' ? -order : order
    }
    const sorted = [...visibleTransactions].sort(compare)
    const incomeTransactions = sorted.filter((transaction) => transaction.type === 'income')
    const expenseTransactions = new Map<string, DisplayTransaction[]>()
    for (const transaction of sorted) {
      if (transaction.type !== 'expense') continue
      const mainCategory = transaction.mainCategory ?? transaction.category
      const groupTransactions = expenseTransactions.get(mainCategory) ?? []
      groupTransactions.push(transaction)
      expenseTransactions.set(mainCategory, groupTransactions)
    }

    return [
      ...(incomeTransactions.length
        ? [{
            key: INCOME_CATEGORY,
            label: 'הכנסות',
            transactions: incomeTransactions,
            total: incomeTransactions.reduce((sum, transaction) => sum + transaction.amount, 0),
            freshness: getGroupFreshnessColor(incomeTransactions),
          }]
        : []),
      ...expenseGroups.flatMap((group) => {
        const groupTransactions = expenseTransactions.get(group.name)
        return groupTransactions?.length
          ? [{
              key: group.name,
              label: group.name,
              transactions: groupTransactions,
              total: groupTransactions.reduce((sum, transaction) => sum + transaction.amount, 0),
              freshness: getGroupFreshnessColor(groupTransactions),
            }]
          : []
      }),
    ]
  }, [expenseGroups, sortBy, visibleTransactions])
  const allGroupsExpanded =
    transactionGroups.length > 0 && transactionGroups.every((group) => expandedGroups.has(group.key))

  function clearFilters() {
    setFilterType('all')
    setFilterMainCategory(ALL_CATEGORIES)
    setFilterSubcategory(ALL_CATEGORIES)
    setSearchText('')
  }

  function toggleGroup(groupKey: string) {
    setExpandedGroups((current) => {
      const next = new Set(current)
      if (next.has(groupKey)) next.delete(groupKey)
      else next.add(groupKey)
      return next
    })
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
            value={filterMainCategory}
            onChange={(event) => {
              setFilterMainCategory(event.target.value)
              setFilterSubcategory(ALL_CATEGORIES)
            }}
            aria-label="סינון לפי קטגוריה ראשית"
          >
            <option value={ALL_CATEGORIES}>כל הקטגוריות הראשיות</option>
            <option value={INCOME_CATEGORY}>הכנסות</option>
            {expenseGroups.map((group) => <option value={group.name} key={group.name}>{group.name}</option>)}
          </select>
          <Icon name="chevron-down" size={15} />
        </label>
        <label className="filter-select">
          <select
            value={filterSubcategory}
            onChange={(event) => setFilterSubcategory(event.target.value)}
            aria-label="סינון לפי תת-קטגוריה"
          >
            <option value={ALL_CATEGORIES}>כל תתי-הקטגוריות</option>
            {subcategoryOptions.map((option) => (
              <option value={option.value} key={option.value}>{option.label}</option>
            ))}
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
        <>
          <div className="group-bulk-toggle-row">
            <button
              className="text-button group-bulk-toggle"
              type="button"
              aria-pressed={allGroupsExpanded}
              onClick={() =>
                setExpandedGroups(
                  allGroupsExpanded
                    ? new Set()
                    : new Set(transactionGroups.map((group) => group.key)),
                )
              }
            >
              <Icon name="chevron-down" size={14} />
              {allGroupsExpanded ? 'סגירת כל הקטגוריות' : 'פתיחת כל הקטגוריות'}
            </button>
          </div>
          <div className="table-scroll">
            <table className="transaction-table">
            <thead>
              <tr>
                <th>תיאור</th>
                <th>קטגוריה</th>
                <th>נוצר בתאריך</th>
                <th>עודכן בתאריך</th>
                <th>סוג</th>
                <th>חישוב</th>
                <th className="amount-heading">סכום</th>
                <th><span className="visually-hidden">פעולות</span></th>
              </tr>
            </thead>
            <tbody>
              {transactionGroups.map((group) => {
                const isExpanded = expandedGroups.has(group.key)
                return (
                  <Fragment key={group.key}>
                    <tr className="transaction-group-row">
                      <th colSpan={8} scope="rowgroup">
                        <button
                          className="transaction-group-toggle"
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => toggleGroup(group.key)}
                        >
                          <Icon name="chevron-down" size={15} />
                          <span
                            className={`transaction-group-label freshness-${group.freshness}`}
                            title={getGroupFreshnessLabel(group.freshness)}
                          >
                            {group.label}
                          </span>
                          <small>{group.transactions.length} תנועות</small>
                          <small className="transaction-group-total">סה״כ {formatMoney(group.total)}</small>
                        </button>
                      </th>
                    </tr>
                    {isExpanded && group.transactions.map((transaction) => (
                      <TransactionRow
                        key={`${transaction.id}-${transaction.occurrenceMonth}`}
                        transaction={transaction}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        onMarkUpdated={onMarkUpdated}
                      />
                    ))}
                  </Fragment>
                )
              })}
            </tbody>
            </table>
          </div>
        </>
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
  onMarkUpdated,
}: {
  transaction: DisplayTransaction
  onEdit: (transaction: DisplayTransaction) => void
  onDelete: (transaction: DisplayTransaction) => void
  onMarkUpdated: (transaction: DisplayTransaction) => void
}) {
  const calculationInput = transaction.amountCalculation?.input ?? transaction.amountExpression
  const rowCategory = transaction.type === 'expense'
    ? transaction.subcategory
    : transaction.category
  const rowDescription = transaction.description ||
    (transaction.type === 'income'
      ? transaction.category
      : transaction.subcategory ?? (transaction.mainCategory ? transaction.category : ''))
  const updateDate = transaction.updatedAt ?? transaction.createdAt ?? transaction.date
  const freshnessColor = getUpdateFreshnessColor(updateDate)
  const freshnessLabel = getFreshnessLabel(freshnessColor)

  return (
    <tr>
      <td>
        <div className="transaction-description">
          <span className={`transaction-type-icon ${transaction.type}`}>
            {transaction.type === 'income' ? <IncomeSymbol /> : <ExpenseSymbol />}
          </span>
          <div>
            {rowDescription && (
              <strong className={`freshness-${freshnessColor}`} title={freshnessLabel}>
                {rowDescription}
              </strong>
            )}
            {transaction.recurring && <small className="recurring-label">חודשי</small>}
          </div>
        </div>
      </td>
      <td>
        <div className="transaction-category-cell">
          {rowCategory && <span className="category-pill">{rowCategory}</span>}
          {transaction.isInvestment && <small className="investment-label">השקעה</small>}
          {transaction.paymentMethod && (
            <small className="payment-method-label">
              {transaction.paymentMethod === 'cash' ? 'מזומן' : 'אשראי'}
            </small>
          )}
        </div>
      </td>
      <td className="transaction-date">{formatDate(transaction.createdAt ?? transaction.date)}</td>
      <td>
        <div className="updated-date-cell">
          <span className="transaction-date">
            {formatDate(updateDate)}
          </span>
          <button
            className="icon-button row-action updated-date-action"
            type="button"
            onClick={() => onMarkUpdated(transaction)}
            aria-label="עדכון תאריך העדכון להיום"
            title="עדכון תאריך העדכון להיום"
          >
            <Icon name="calendar" size={16} />
          </button>
        </div>
      </td>
      <td>
        <span className={`type-label ${transaction.type}`}>
          <i />
          {transaction.type === 'income' ? 'הכנסה' : 'הוצאה'}
        </span>
      </td>
      <td className="calculation-cell">
        {calculationInput && (
          <span className="calculation-pill" dir="ltr" aria-label={`חישוב סכום: ${calculationInput}`}>
            {calculationInput}
          </span>
        )}
      </td>
      <td className={`transaction-amount ${transaction.isInvestment ? 'investment' : transaction.type}`}>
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
