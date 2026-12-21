import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent, ReactNode } from 'react'
import './App.css'
import {
  DEFAULT_CATEGORIES,
  STORAGE_KEY,
  createSampleData,
  downloadFile,
  formatDate,
  formatMoney,
  getMonthTransactions,
  loadAppData,
  localDateString,
  monthKey,
  monthLabel,
  shiftMonth,
  transactionsToCsv,
  validateAppData,
} from './data'
import type { AppData, DisplayTransaction, Transaction, TransactionType } from './types'

const DashboardCharts = lazy(() => import('./Charts'))

type IconName =
  | 'arrow-left'
  | 'arrow-right'
  | 'calendar'
  | 'check'
  | 'chevron-down'
  | 'download'
  | 'edit'
  | 'filter'
  | 'moon'
  | 'plus'
  | 'search'
  | 'sun'
  | 'trash'
  | 'upload'
  | 'wallet'
  | 'x'

const iconPaths: Record<IconName, ReactNode> = {
  'arrow-left': <path d="m15 18-6-6 6-6" />,
  'arrow-right': <path d="m9 18 6-6-6-6" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 11h18" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  'chevron-down': <path d="m7 10 5 5 5-5" />,
  download: (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5M12 15V3" />
    </>
  ),
  edit: (
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
    </>
  ),
  filter: <path d="M4 7h16M7 12h10m-7 5h4" />,
  moon: <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />,
  plus: <path d="M12 5v14m-7-7h14" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18m-2 0-.9 14H5.9L5 6m4 0V4h6v2m-5 4v6m4-6v6" />
    </>
  ),
  upload: (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m17 8-5-5-5 5m5-5v12" />
    </>
  ),
  wallet: (
    <>
      <path d="M20 8V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15v10a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V6" />
      <path d="M16 14h.01" />
    </>
  ),
  x: <path d="m18 6-12 12M6 6l12 12" />,
}

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {iconPaths[name]}
    </svg>
  )
}

interface TransactionForm {
  type: TransactionType
  amount: string
  category: string
  date: string
  description: string
  recurring: boolean
}

const today = () => localDateString(new Date())
const emptyForm = (type: TransactionType = 'expense'): TransactionForm => ({
  type,
  amount: '',
  category: DEFAULT_CATEGORIES[type][0],
  date: today(),
  description: '',
  recurring: false,
})

function makeId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `entry-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function useInitialData() {
  const [initial] = useState(loadAppData)
  return initial
}

function App() {
  const initial = useInitialData()
  const [data, setData] = useState<AppData>(initial.data)
  const [storageError, setStorageError] = useState<string | null>(initial.error)
  const [selectedMonth, setSelectedMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('bayit-budget-theme') === 'dark'
    } catch {
      return false
    }
  })
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<TransactionForm>(emptyForm())
  const [categoryDraft, setCategoryDraft] = useState('')
  const [showCategoryInput, setShowCategoryInput] = useState(false)
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [searchText, setSearchText] = useState('')
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc')
  const [budgetCategory, setBudgetCategory] = useState('__overall__')
  const [budgetAmount, setBudgetAmount] = useState('')
  const [notice, setNotice] = useState<string | null>(initial.error)
  const [noticeKind, setNoticeKind] = useState<'error' | 'success'>('error')
  const importInput = useRef<HTMLInputElement>(null)
  const noticeTimer = useRef<number | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light'
  }, [darkMode])

  useEffect(() => {
    return () => {
      if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current)
    }
  }, [])

  const monthTransactions = useMemo(
    () => getMonthTransactions(data.transactions, selectedMonth),
    [data.transactions, selectedMonth],
  )
  const totalIncome = monthTransactions.reduce(
    (total, transaction) => total + (transaction.type === 'income' ? transaction.amount : 0),
    0,
  )
  const totalExpenses = monthTransactions.reduce(
    (total, transaction) => total + (transaction.type === 'expense' ? transaction.amount : 0),
    0,
  )
  const netBalance = totalIncome - totalExpenses
  const savingsRate = totalIncome > 0 ? (netBalance / totalIncome) * 100 : 0
  const categoriesForType = (type: TransactionType) => [
    ...DEFAULT_CATEGORIES[type],
    ...data.customCategories[type],
  ]
  const allCategories = [...new Set([...categoriesForType('expense'), ...categoriesForType('income')])]

  const categoryTotals = useMemo(() => {
    const totals = new Map<string, number>()
    for (const transaction of monthTransactions) {
      if (transaction.type === 'expense') {
        totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount)
      }
    }
    return [...totals.entries()].sort((first, second) => second[1] - first[1])
  }, [monthTransactions])

  const trends = useMemo(() => {
    return Array.from({ length: 6 }, (_, index) => {
      const date = shiftMonth(selectedMonth, index - 5)
      const entries = getMonthTransactions(data.transactions, date)
      return {
        label: new Intl.DateTimeFormat('he-IL', { month: 'short' }).format(date),
        income: entries.reduce((sum, entry) => sum + (entry.type === 'income' ? entry.amount : 0), 0),
        expenses: entries.reduce((sum, entry) => sum + (entry.type === 'expense' ? entry.amount : 0), 0),
      }
    })
  }, [data.transactions, selectedMonth])

  const visibleTransactions = useMemo(() => {
    const filtered = monthTransactions.filter((transaction) => {
      const matchesType = filterType === 'all' || transaction.type === filterType
      const matchesCategory = filterCategory === 'all' || transaction.category === filterCategory
      const query = searchText.trim().toLocaleLowerCase('he')
      const matchesSearch =
        !query ||
        transaction.description.toLocaleLowerCase('he').includes(query) ||
        transaction.category.toLocaleLowerCase('he').includes(query)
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
  }, [filterCategory, filterType, monthTransactions, searchText, sortBy])

  const monthBudgets = data.budgets.filter((budget) => budget.month === monthKey(selectedMonth))

  function updateData(updater: (current: AppData) => AppData) {
    const updated = updater(data)
    setData(updated)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
      setStorageError(null)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'שגיאה לא ידועה'
      setStorageError(`שמירת הנתונים נכשלה: ${message}`)
    }
  }

  function announce(message: string, kind: 'success' | 'error' = 'success') {
    setNotice(message)
    setNoticeKind(kind)
    if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(null), 4200)
  }

  function toggleTheme() {
    const nextTheme = !darkMode
    setDarkMode(nextTheme)
    try {
      localStorage.setItem('bayit-budget-theme', nextTheme ? 'dark' : 'light')
    } catch {
      announce('לא ניתן לשמור את העדפת התצוגה בדפדפן.', 'error')
    }
  }

  function openNewTransaction(type: TransactionType = 'expense') {
    setEditingId(null)
    setForm(emptyForm(type))
    setCategoryDraft('')
    setShowCategoryInput(false)
    setShowForm(true)
  }

  function openEditTransaction(transaction: DisplayTransaction) {
    const storedTransaction = data.transactions.find((entry) => entry.id === transaction.id)
    if (!storedTransaction) return
    setEditingId(storedTransaction.id)
    setForm({
      type: storedTransaction.type,
      amount: (storedTransaction.amount / 100).toFixed(2),
      category: storedTransaction.category,
      date: storedTransaction.recurring ? storedTransaction.date : transaction.date,
      description: storedTransaction.description,
      recurring: storedTransaction.recurring,
    })
    setCategoryDraft('')
    setShowCategoryInput(false)
    setShowForm(true)
  }

  function saveTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amountValue = Number(form.amount)
    const amount = Math.round(amountValue * 100)
    if (!Number.isFinite(amountValue) || amount <= 0 || !Number.isSafeInteger(amount)) {
      announce('יש להזין סכום חיובי ותקין.', 'error')
      return
    }
    if (!form.category || !form.date) {
      announce('יש לבחור קטגוריה ותאריך.', 'error')
      return
    }
    const transaction: Transaction = {
      id: editingId ?? makeId(),
      type: form.type,
      amount,
      category: form.category,
      date: form.date,
      description: form.description.trim(),
      recurring: form.recurring,
    }
    updateData((current) => ({
      ...current,
      transactions: editingId
        ? current.transactions.map((entry) => (entry.id === editingId ? transaction : entry))
        : [transaction, ...current.transactions],
    }))
    setShowForm(false)
    announce(editingId ? 'התנועה עודכנה בהצלחה.' : 'התנועה נוספה בהצלחה.')
  }

  function deleteTransaction(transaction: DisplayTransaction) {
    const message = transaction.recurring
      ? 'למחוק את התנועה החוזרת ואת כל ההופעות שלה?'
      : 'למחוק את התנועה הזו? לא ניתן לשחזר אותה.'
    if (!window.confirm(message)) return
    updateData((current) => ({
      ...current,
      transactions: current.transactions.filter((entry) => entry.id !== transaction.id),
    }))
    announce('התנועה נמחקה.')
  }

  function addCustomCategory() {
    const name = categoryDraft.trim()
    if (!name) return
    const existing = categoriesForType(form.type)
    if (existing.some((category) => category.toLocaleLowerCase('he') === name.toLocaleLowerCase('he'))) {
      announce('הקטגוריה הזו כבר קיימת.', 'error')
      return
    }
    updateData((current) => ({
      ...current,
      customCategories: {
        ...current.customCategories,
        [form.type]: [...current.customCategories[form.type], name],
      },
    }))
    setForm((current) => ({ ...current, category: name }))
    setCategoryDraft('')
    setShowCategoryInput(false)
    announce('הקטגוריה נוספה.')
  }

  function addBudget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amountValue = Number(budgetAmount)
    const limit = Math.round(amountValue * 100)
    if (!Number.isFinite(amountValue) || limit <= 0 || !Number.isSafeInteger(limit)) {
      announce('יש להזין יעד תקציב חיובי ותקין.', 'error')
      return
    }
    const category = budgetCategory === '__overall__' ? null : budgetCategory
    const id = makeId()
    updateData((current) => {
      const exists = current.budgets.some(
        (budget) => budget.month === monthKey(selectedMonth) && budget.category === category,
      )
      return {
        ...current,
        budgets: exists
          ? current.budgets.map((budget) =>
              budget.month === monthKey(selectedMonth) && budget.category === category
                ? { ...budget, limit }
                : budget,
            )
          : [...current.budgets, { id, month: monthKey(selectedMonth), category, limit }],
      }
    })
    setBudgetAmount('')
    announce('יעד התקציב נשמר.')
  }

  function removeBudget(budgetId: string) {
    updateData((current) => ({
      ...current,
      budgets: current.budgets.filter((budget) => budget.id !== budgetId),
    }))
    announce('יעד התקציב הוסר.')
  }

  async function importJson(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const imported = validateAppData(JSON.parse(await file.text()))
      if (!window.confirm('ייבוא הגיבוי יחליף את כל הנתונים הקיימים. להמשיך?')) return
      updateData(() => imported)
      announce('הנתונים יובאו בהצלחה.')
    } catch (error) {
      announce(error instanceof Error ? `הייבוא נכשל: ${error.message}` : 'הייבוא נכשל.', 'error')
    } finally {
      event.target.value = ''
    }
  }

  function clearSampleData() {
    if (!window.confirm('להסיר את תנועות ויעדי הדוגמה?')) return
    updateData((current) => ({
      ...current,
      transactions: current.transactions.filter((transaction) => !transaction.id.startsWith('sample-')),
      budgets: current.budgets.filter((budget) => !budget.id.startsWith('sample-')),
    }))
    announce('נתוני הדוגמה הוסרו.')
  }

  function restoreSampleData() {
    if (!window.confirm('הוספת הדוגמאות תחליף את הנתונים הנוכחיים. להמשיך?')) return
    updateData(() => createSampleData())
    announce('נתוני הדוגמה שוחזרו.')
  }

  function changeTransactionType(type: TransactionType) {
    setForm((current) => ({
      ...current,
      type,
      category: categoriesForType(type)[0] ?? '',
    }))
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href="#" aria-label="התקציב שלנו - ראש העמוד">
            <span className="brand-mark"><Icon name="wallet" size={22} /></span>
            <span>
              <strong>התקציב שלנו</strong>
              <small>עושים סדר בכסף</small>
            </span>
          </a>
          <div className="topbar-actions">
            <button
              className="icon-button theme-toggle"
              type="button"
              onClick={toggleTheme}
              aria-label={darkMode ? 'מעבר למצב בהיר' : 'מעבר למצב כהה'}
              title={darkMode ? 'מצב בהיר' : 'מצב כהה'}
            >
              <Icon name={darkMode ? 'sun' : 'moon'} />
            </button>
            <div className="header-divider" />
            <button className="button button-quiet header-export" type="button" onClick={() => importInput.current?.click()}>
              <Icon name="upload" size={17} />
              <span>ייבוא גיבוי</span>
            </button>
            <input
              ref={importInput}
              className="visually-hidden"
              type="file"
              accept="application/json,.json"
              onChange={importJson}
              aria-hidden="true"
              tabIndex={-1}
            />
            <button
              className="button button-quiet header-export"
              type="button"
              onClick={() =>
                downloadFile(
                  `budget-backup-${monthKey(new Date())}.json`,
                  JSON.stringify(data, null, 2),
                  'application/json;charset=utf-8',
                )
              }
            >
              <Icon name="download" size={17} />
              <span>ייצוא גיבוי</span>
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">התמונה הכלכלית שלכם</p>
            <h1>שלום, הנה התקציב שלכם</h1>
            <p className="welcome-copy">כל ההכנסות וההוצאות, במקום אחד ברור.</p>
          </div>
          <div className="month-picker" aria-label="בחירת חודש">
            <button
              className="icon-button month-arrow"
              type="button"
              onClick={() => setSelectedMonth((current) => shiftMonth(current, 1))}
              aria-label="החודש הבא"
            >
              <Icon name="arrow-right" />
            </button>
            <span className="month-current">
              <Icon name="calendar" size={17} />
              <strong>{monthLabel(selectedMonth)}</strong>
            </span>
            <button
              className="icon-button month-arrow"
              type="button"
              onClick={() => setSelectedMonth((current) => shiftMonth(current, -1))}
              aria-label="החודש הקודם"
            >
              <Icon name="arrow-left" />
            </button>
          </div>
        </section>

        {(storageError || notice) && (
          <div className={`notice ${noticeKind === 'error' || storageError ? 'notice-error' : 'notice-success'}`} role="status">
            <span>{storageError ?? notice}</span>
            {notice && (
              <button type="button" onClick={() => setNotice(null)} aria-label="סגירת הודעה">
                <Icon name="x" size={16} />
              </button>
            )}
          </div>
        )}

        <section className="kpi-grid" aria-label="סיכום חודשי">
          <KpiCard
            label="הכנסות החודש"
            amount={totalIncome}
            note={`${monthTransactions.filter((entry) => entry.type === 'income').length} תנועות`}
            tone="income"
            icon={<IncomeSymbol />}
          />
          <KpiCard
            label="הוצאות החודש"
            amount={totalExpenses}
            note={`${monthTransactions.filter((entry) => entry.type === 'expense').length} תנועות`}
            tone="expense"
            icon={<ExpenseSymbol />}
          />
          <KpiCard
            label="יתרה נטו"
            amount={netBalance}
            note={netBalance >= 0 ? 'נשארו לכם החודש' : 'ההוצאות גבוהות מההכנסות'}
            tone={netBalance >= 0 ? 'balance' : 'expense'}
            icon={<Icon name="wallet" size={19} />}
          />
          <KpiCard
            label="אחוז חיסכון"
            amount={null}
            value={`${Math.round(savingsRate)}%`}
            note={totalIncome > 0 ? 'מההכנסה החודשית' : 'הוסיפו הכנסה לחישוב'}
            tone="saving"
            icon={<SavingsSymbol />}
          />
        </section>

        <Suspense
          fallback={
            <section className="charts-grid" aria-label="טוענים גרפים">
              <div className="panel chart-panel" />
              <div className="panel chart-panel" />
            </section>
          }
        >
          <DashboardCharts
            categoryTotals={categoryTotals}
            totalExpenses={totalExpenses}
            trends={trends}
          />
        </Suspense>

        <section className="panel budget-panel">
          <div className="panel-heading budget-heading">
            <div>
              <h2>יעדי תקציב</h2>
              <p>שומרים על מסגרת ההוצאות החודשית</p>
            </div>
            <span className="panel-icon"><Icon name="wallet" size={17} /></span>
          </div>
          <form className="budget-form" onSubmit={addBudget}>
            <label>
              <span>יעד עבור</span>
              <select value={budgetCategory} onChange={(event) => setBudgetCategory(event.target.value)}>
                <option value="__overall__">כל ההוצאות</option>
                {categoriesForType('expense').map((category) => (
                  <option value={category} key={category}>{category}</option>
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
                  value={budgetAmount}
                  onChange={(event) => setBudgetAmount(event.target.value)}
                  placeholder="למשל 8,000"
                  required
                />
              </div>
            </label>
            <button className="button button-secondary budget-submit" type="submit">
              <Icon name="plus" size={17} />
              שמירת יעד
            </button>
          </form>
          {monthBudgets.length ? (
            <div className="budget-list">
              {monthBudgets.map((budget) => {
                const spent = monthTransactions.reduce(
                  (sum, transaction) =>
                    transaction.type === 'expense' &&
                    (budget.category === null || transaction.category === budget.category)
                      ? sum + transaction.amount
                      : sum,
                  0,
                )
                const progress = Math.min((spent / budget.limit) * 100, 100)
                const warning = progress >= 100 ? 'over' : progress >= 80 ? 'near' : 'safe'
                return (
                  <div className="budget-item" key={budget.id}>
                    <div className="budget-item-top">
                      <div>
                        <strong>{budget.category ?? 'כל ההוצאות'}</strong>
                        <span>{formatMoney(spent)} מתוך {formatMoney(budget.limit)}</span>
                      </div>
                      <div className="budget-item-end">
                        <strong className={`budget-percent ${warning}`}>{Math.round((spent / budget.limit) * 100)}%</strong>
                        <button className="icon-button budget-delete" type="button" onClick={() => removeBudget(budget.id)} aria-label="הסרת יעד התקציב">
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    </div>
                    <div
                      className={`progress-track ${warning}`}
                      role="progressbar"
                      aria-label={`ניצול תקציב ${budget.category ?? 'כללי'}`}
                      aria-valuenow={Math.min(100, Math.round((spent / budget.limit) * 100))}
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
              })}
            </div>
          ) : (
            <div className="budget-empty">
              <span>עוד אין יעדים לחודש הזה.</span>
              <span>הגדירו תקרה ותוכלו לעקוב אחרי ההתקדמות.</span>
            </div>
          )}
        </section>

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
                onClick={() => downloadFile(`transactions-${monthKey(selectedMonth)}.csv`, transactionsToCsv(data.transactions), 'text/csv;charset=utf-8')}
              >
                <Icon name="download" size={17} />
                ייצוא CSV
              </button>
              {data.transactions.some((transaction) => transaction.id.startsWith('sample-')) ? (
                <button className="button button-quiet danger-quiet" type="button" onClick={clearSampleData}>
                  <Icon name="trash" size={16} />
                  ניקוי דוגמאות
                </button>
              ) : (
                <button className="button button-quiet" type="button" onClick={restoreSampleData}>
                  <Icon name="wallet" size={16} />
                  טען דוגמאות
                </button>
              )}
              <button className="button button-primary" type="button" onClick={() => openNewTransaction()}>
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
              <select value={filterType} onChange={(event) => setFilterType(event.target.value as 'all' | TransactionType)} aria-label="סינון לפי סוג תנועה">
                <option value="all">כל התנועות</option>
                <option value="income">הכנסות</option>
                <option value="expense">הוצאות</option>
              </select>
              <Icon name="chevron-down" size={15} />
            </label>
            <label className="filter-select">
              <select value={filterCategory} onChange={(event) => setFilterCategory(event.target.value)} aria-label="סינון לפי קטגוריה">
                <option value="all">כל הקטגוריות</option>
                {allCategories.map((category) => <option value={category} key={category}>{category}</option>)}
              </select>
              <Icon name="chevron-down" size={15} />
            </label>
            <label className="filter-select sort-select">
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value as typeof sortBy)} aria-label="מיון תנועות">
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
                      onEdit={openEditTransaction}
                      onDelete={deleteTransaction}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-transactions">
              <span className="empty-icon"><Icon name="wallet" size={24} /></span>
              <strong>{monthTransactions.length ? 'לא נמצאו תנועות מתאימות' : 'עדיין אין תנועות בחודש הזה'}</strong>
              <p>{monthTransactions.length ? 'נסו לשנות את הסינון או את מילות החיפוש.' : 'הוסיפו את ההכנסה או ההוצאה הראשונה שלכם.'}</p>
              {!monthTransactions.length && (
                <button className="button button-secondary" type="button" onClick={() => openNewTransaction()}>
                  <Icon name="plus" size={17} />
                  הוספת תנועה
                </button>
              )}
            </div>
          )}

          <div className="transaction-footer">
            <button
              className="text-button"
              type="button"
              onClick={() => {
                setFilterType('all')
                setFilterCategory('all')
                setSearchText('')
              }}
            >
              ניקוי סינון
            </button>
            <span>מוצגות {visibleTransactions.length} מתוך {monthTransactions.length} תנועות</span>
          </div>
        </section>

        <footer className="app-footer">
          <span>הנתונים שלכם נשמרים באופן פרטי במכשיר הזה</span>
          <button type="button" className="text-button" onClick={() => setSelectedMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>
            חזרה לחודש הנוכחי
          </button>
        </footer>
      </main>

      {showForm && (
        <div
          className="modal-backdrop"
          onKeyDown={(event) => event.key === 'Escape' && setShowForm(false)}
          onMouseDown={(event) => event.target === event.currentTarget && setShowForm(false)}
        >
          <section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-modal-title">
            <div className="modal-heading">
              <div>
                <h2 id="transaction-modal-title">{editingId ? 'עריכת תנועה' : 'תנועה חדשה'}</h2>
                <p>{editingId ? 'עדכנו את פרטי התנועה' : 'הוסיפו הכנסה או הוצאה לתקציב'}</p>
              </div>
              <button className="icon-button" type="button" onClick={() => setShowForm(false)} aria-label="סגירת הטופס">
                <Icon name="x" />
              </button>
            </div>
            <form onSubmit={saveTransaction}>
              <div className="form-type-toggle" role="group" aria-label="סוג התנועה">
                <button type="button" className={form.type === 'expense' ? 'active expense-tab' : ''} onClick={() => changeTransactionType('expense')}>
                  הוצאה
                </button>
                <button type="button" className={form.type === 'income' ? 'active income-tab' : ''} onClick={() => changeTransactionType('income')}>
                  הכנסה
                </button>
              </div>
              <label className="form-field">
                <span>סכום <b>*</b></span>
                <div className="currency-input modal-currency-input">
                  <span>₪</span>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.amount}
                    onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))}
                    placeholder="0.00"
                    autoFocus
                    required
                  />
                </div>
              </label>
              <div className="form-grid">
                <label className="form-field">
                  <span>קטגוריה <b>*</b></span>
                  <select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} required>
                    {categoriesForType(form.type).map((category) => <option value={category} key={category}>{category}</option>)}
                  </select>
                </label>
                <label className="form-field">
                  <span>תאריך <b>*</b></span>
                  <input type="date" value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))} required />
                </label>
              </div>
              <button className="add-category-toggle" type="button" onClick={() => setShowCategoryInput((current) => !current)}>
                <Icon name="plus" size={15} />
                הוספת קטגוריה חדשה
              </button>
              {showCategoryInput && (
                <div className="new-category-row">
                  <input
                    value={categoryDraft}
                    onChange={(event) => setCategoryDraft(event.target.value)}
                    onKeyDown={(event) => event.key === 'Enter' && (event.preventDefault(), addCustomCategory())}
                    placeholder="שם הקטגוריה"
                    aria-label="שם הקטגוריה החדשה"
                  />
                  <button className="button button-secondary" type="button" onClick={addCustomCategory}>הוספה</button>
                </div>
              )}
              <label className="form-field">
                <span>תיאור</span>
                <input
                  type="text"
                  value={form.description}
                  onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                  placeholder="למשל: קניות לשבת"
                  maxLength={120}
                />
              </label>
              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={form.recurring}
                  onChange={(event) => setForm((current) => ({ ...current, recurring: event.target.checked }))}
                />
                <span className="custom-checkbox"><Icon name="check" size={13} /></span>
                <span>
                  <strong>תנועה חוזרת מדי חודש</strong>
                  <small>התנועה תופיע גם בחודשים הבאים</small>
                </span>
              </label>
              {editingId && form.recurring && (
                <p className="recurring-note">שינוי התנועה החוזרת יעדכן גם את ההופעות שלה בחודשים אחרים.</p>
              )}
              <div className="modal-actions">
                <button className="button button-primary modal-submit" type="submit">
                  <Icon name={editingId ? 'check' : 'plus'} size={17} />
                  {editingId ? 'שמירת שינויים' : 'הוספת תנועה'}
                </button>
                <button className="button button-quiet" type="button" onClick={() => setShowForm(false)}>ביטול</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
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
            <strong>{transaction.description || transaction.category}</strong>
            {transaction.recurring && <small className="recurring-label">חודשי</small>}
          </div>
        </div>
      </td>
      <td><span className="category-pill">{transaction.category}</span></td>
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

function IncomeSymbol() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 19V5m-6 6 6-6 6 6" />
    </svg>
  )
}

function ExpenseSymbol() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5v14m6-6-6 6-6-6" />
    </svg>
  )
}

function SavingsSymbol() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v18m6-13H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  )
}

function ReceiptSymbol() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 3v18l3-2 3 2 2-2 3 2 2-2 3 2V3l-3 2-3-2-2 2-3-2-3 2Z" />
      <path d="M9 9h6m-6 4h6" />
    </svg>
  )
}

export default App
