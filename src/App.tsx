import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import './App.css'
import BudgetPanel from './components/BudgetPanel'
import { Icon } from './components/Icons'
import SummaryCards from './components/SummaryCards'
import TransactionModal from './components/TransactionModal'
import TransactionsPanel from './components/TransactionsPanel'
import DeleteTransactionDialog from './components/DeleteTransactionDialog'
import StudyFundsPanel from './components/StudyFundsPanel'
import {
  DEFAULT_CATEGORIES,
  STORAGE_KEY,
  applyRecurringEdit,
  applyRecurringDeleteFromMonth,
  backupFileName,
  downloadFile,
  getExpenseCategoryGroups,
  getExpenseCategoryOptions,
  getMonthTransactions,
  loadAppData,
  localDateString,
  monthKey,
  monthLabel,
  normalizeAccountHolder,
  shiftMonth,
  transactionCategoryKey,
  transactionCategoryLabel,
  validateAppData,
} from './data'
import type {
  AppData,
  ChildSavingsAccount,
  ChildSavingsAccountInput,
  DisplayTransaction,
  InvestmentProvidentFund,
  InvestmentProvidentFundInput,
  PensionFund,
  PensionFundInput,
  PensionProductRecord,
  PensionProductSubmission,
  ProvidentFund,
  ProvidentFundInput,
  StudyFund,
  StudyFundInput,
  Transaction,
  TransactionType,
} from './types'

const DashboardCharts = lazy(() => import('./components/DashboardCharts'))

function makeId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `entry-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function App() {
  const [initial] = useState(loadAppData)
  const [data, setData] = useState<AppData>(initial.data)
  const [storageError, setStorageError] = useState<string | null>(initial.error)
  const [selectedMonth, setSelectedMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  )
  const [activeView, setActiveView] = useState<'budget' | 'pension'>('budget')
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('bayit-budget-theme') === 'dark'
    } catch {
      return false
    }
  })
  const [showForm, setShowForm] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [editingOccurrenceDate, setEditingOccurrenceDate] = useState<string | null>(null)
  const [deletingTransaction, setDeletingTransaction] = useState<DisplayTransaction | null>(null)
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
    (total, transaction) =>
      total + (transaction.type === 'expense' && !transaction.isInvestment ? transaction.amount : 0),
    0,
  )
  const totalInvestments = monthTransactions.reduce(
    (total, transaction) =>
      total + (transaction.type === 'expense' && transaction.isInvestment ? transaction.amount : 0),
    0,
  )
  const netBalance = totalIncome - totalExpenses - totalInvestments
  const savingsRate = totalIncome > 0 ? (netBalance / totalIncome) * 100 : 0
  const expenseCategoryGroups = getExpenseCategoryGroups(data.customExpenseCategories)
  const legacyExpenseCategories = [
    ...new Set([
      ...data.customCategories.expense,
      ...data.transactions
        .filter((transaction) => transaction.type === 'expense' && !transaction.mainCategory)
        .map((transaction) => transaction.category),
    ]),
  ]
  const expenseCategoryOptions = getExpenseCategoryOptions(expenseCategoryGroups, legacyExpenseCategories)
  const incomeCategories = [
    ...new Set([...DEFAULT_CATEGORIES.income, ...data.customCategories.income]),
  ]
  const categoryTotals = useMemo(() => {
    const totals = new Map<string, { category: string; mainCategory: string; amount: number }>()
    for (const transaction of monthTransactions) {
      if (transaction.type === 'expense' && !transaction.isInvestment) {
        const key = transactionCategoryKey(transaction)
        const total = totals.get(key)
        if (total) {
          total.amount += transaction.amount
        } else {
          totals.set(key, {
            category: transactionCategoryLabel(transaction),
            mainCategory: transaction.mainCategory ?? transaction.category,
            amount: transaction.amount,
          })
        }
      }
    }
    return [...totals.values()].sort((first, second) => second.amount - first.amount)
  }, [monthTransactions])
  const trends = useMemo(
    () =>
      Array.from({ length: 6 }, (_, index) => {
        const date = shiftMonth(selectedMonth, index - 5)
        const entries = getMonthTransactions(data.transactions, date)
        return {
          label: new Intl.DateTimeFormat('he-IL', { month: 'short' }).format(date),
          income: entries.reduce((sum, entry) => sum + (entry.type === 'income' ? entry.amount : 0), 0),
          expenses: entries.reduce(
            (sum, entry) => sum + (entry.type === 'expense' && !entry.isInvestment ? entry.amount : 0),
            0,
          ),
          investments: entries.reduce(
            (sum, entry) => sum + (entry.type === 'expense' && entry.isInvestment ? entry.amount : 0),
            0,
          ),
        }
      }),
    [data.transactions, selectedMonth],
  )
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

  function announce(message: string, kind: 'error' | 'success' = 'success') {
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

  function openNewTransaction() {
    setEditingTransaction(null)
    setEditingOccurrenceDate(null)
    setShowForm(true)
  }

  function openEditTransaction(transaction: DisplayTransaction) {
    const storedTransaction = data.transactions.find((entry) => entry.id === transaction.id)
    if (!storedTransaction) return
    setEditingTransaction(storedTransaction)
    setEditingOccurrenceDate(transaction.date)
    setShowForm(true)
  }

  function saveTransaction(values: Omit<Transaction, 'id'>) {
    if (editingTransaction?.recurring && values.date.slice(0, 7) !== monthKey(selectedMonth)) {
      announce('התאריך של תנועה חוזרת צריך להיות בחודש הנבחר.', 'error')
      return
    }
    const transactionId = editingTransaction?.id ?? makeId()
    const today = localDateString(new Date())
    const updatedValues = {
      ...values,
      ...(editingTransaction
        ? { createdAt: editingTransaction.createdAt ?? editingTransaction.date }
        : { createdAt: today }),
      updatedAt: today,
    }
    const transaction = {
      ...updatedValues,
      id: transactionId,
      ...(values.recurring
        ? { seriesId: editingTransaction?.seriesId ?? editingTransaction?.id ?? transactionId }
        : {}),
    }
    updateData((current) => ({
      ...current,
      transactions: editingTransaction
        ? editingTransaction.recurring
          ? applyRecurringEdit(
              current.transactions,
              editingTransaction,
              updatedValues,
              selectedMonth,
              makeId(),
            )
          : current.transactions.map((entry) => (entry.id === editingTransaction.id ? transaction : entry))
        : [transaction, ...current.transactions],
    }))
    setShowForm(false)
    announce(editingTransaction ? 'התנועה עודכנה בהצלחה.' : 'התנועה נוספה בהצלחה.')
  }

  function saveStudyFund(values: StudyFundInput, existingFund: StudyFund | null) {
    const fund: StudyFund = {
      ...values,
      id: existingFund?.id ?? makeId(),
      updatedAt: localDateString(new Date()),
    }
    updateData((current) => {
      const updatedFunds = existingFund
        ? current.studyFunds.map((entry) => entry.id === existingFund.id ? fund : entry)
        : [fund, ...current.studyFunds]
      const ownerKey = normalizeAccountHolder(fund.accountHolder)
      const studyFunds = fund.isActive
        ? updatedFunds.map((entry) =>
            entry.id !== fund.id && normalizeAccountHolder(entry.accountHolder) === ownerKey
              ? { ...entry, isActive: false }
              : entry,
          )
        : updatedFunds
      return {
        ...current,
        studyFunds,
      }
    })
    announce(existingFund ? 'פרטי הקרן עודכנו.' : 'קרן ההשתלמות נוספה.')
  }

  function saveProvidentFund(values: ProvidentFundInput, existingFund: ProvidentFund | null) {
    const fund: ProvidentFund = {
      ...values,
      id: existingFund?.id ?? makeId(),
      updatedAt: localDateString(new Date()),
    }
    updateData((current) => ({
      ...current,
      providentFunds: existingFund
        ? current.providentFunds.map((entry) => entry.id === existingFund.id ? fund : entry)
        : [fund, ...current.providentFunds],
    }))
    announce(existingFund ? 'פרטי קופת הגמל עודכנו.' : 'קופת הגמל נוספה.')
  }

  function saveInvestmentProvidentFund(
    values: InvestmentProvidentFundInput,
    existingFund: InvestmentProvidentFund | null,
  ) {
    const fund: InvestmentProvidentFund = {
      ...values,
      id: existingFund?.id ?? makeId(),
      updatedAt: localDateString(new Date()),
    }
    updateData((current) => ({
      ...current,
      investmentProvidentFunds: existingFund
        ? current.investmentProvidentFunds.map((entry) => entry.id === existingFund.id ? fund : entry)
        : [fund, ...current.investmentProvidentFunds],
    }))
    announce(existingFund ? 'פרטי קופת הגמל להשקעה עודכנו.' : 'קופת הגמל להשקעה נוספה.')
  }

  function savePensionFund(values: PensionFundInput, existingFund: PensionFund | null) {
    const fund: PensionFund = {
      ...values,
      id: existingFund?.id ?? makeId(),
      updatedAt: localDateString(new Date()),
    }
    updateData((current) => ({
      ...current,
      pensionFunds: existingFund
        ? current.pensionFunds.map((entry) => entry.id === existingFund.id ? fund : entry)
        : [fund, ...current.pensionFunds],
    }))
    announce(existingFund ? 'פרטי קרן הפנסיה עודכנו.' : 'קרן הפנסיה נוספה.')
  }

  function saveChildSavingsAccount(
    values: ChildSavingsAccountInput,
    existingAccount: ChildSavingsAccount | null,
  ) {
    const account: ChildSavingsAccount = {
      ...values,
      id: existingAccount?.id ?? makeId(),
    }
    updateData((current) => ({
      ...current,
      childSavingsAccounts: existingAccount
        ? current.childSavingsAccounts.map((entry) => entry.id === existingAccount.id ? account : entry)
        : [account, ...current.childSavingsAccounts],
    }))
    announce(existingAccount ? 'פרטי חיסכון לכל ילד עודכנו.' : 'חיסכון לכל ילד נוסף.')
  }

  function savePensionProduct(submission: PensionProductSubmission) {
    if (submission.kind === 'studyFund') {
      saveStudyFund(submission.values, submission.existingFund)
    } else if (submission.kind === 'providentFund') {
      saveProvidentFund(submission.values, submission.existingFund)
    } else if (submission.kind === 'investmentProvidentFund') {
      saveInvestmentProvidentFund(submission.values, submission.existingFund)
    } else if (submission.kind === 'pensionFund') {
      savePensionFund(submission.values, submission.existingFund)
    } else {
      saveChildSavingsAccount(submission.values, submission.existingFund)
    }
  }

  function deleteStudyFund(fund: StudyFund) {
    updateData((current) => ({
      ...current,
      studyFunds: current.studyFunds.filter((entry) => entry.id !== fund.id),
    }))
    announce('קרן ההשתלמות נמחקה.')
  }

  function deleteProvidentFund(fund: ProvidentFund) {
    updateData((current) => ({
      ...current,
      providentFunds: current.providentFunds.filter((entry) => entry.id !== fund.id),
    }))
    announce('קופת הגמל נמחקה.')
  }

  function deleteInvestmentProvidentFund(fund: InvestmentProvidentFund) {
    updateData((current) => ({
      ...current,
      investmentProvidentFunds: current.investmentProvidentFunds.filter((entry) => entry.id !== fund.id),
    }))
    announce('קופת הגמל להשקעה נמחקה.')
  }

  function deletePensionFund(fund: PensionFund) {
    updateData((current) => ({
      ...current,
      pensionFunds: current.pensionFunds.filter((entry) => entry.id !== fund.id),
    }))
    announce('קרן הפנסיה נמחקה.')
  }

  function deleteChildSavingsAccount(account: ChildSavingsAccount) {
    updateData((current) => ({
      ...current,
      childSavingsAccounts: current.childSavingsAccounts.filter((entry) => entry.id !== account.id),
    }))
    announce('חיסכון לכל ילד נמחק.')
  }

  function deletePensionProduct(product: PensionProductRecord) {
    if (product.kind === 'studyFund') deleteStudyFund(product.fund)
    else if (product.kind === 'providentFund') deleteProvidentFund(product.fund)
    else if (product.kind === 'investmentProvidentFund') deleteInvestmentProvidentFund(product.fund)
    else if (product.kind === 'pensionFund') deletePensionFund(product.fund)
    else deleteChildSavingsAccount(product.fund)
  }

  function deleteTransaction(transaction: DisplayTransaction) {
    setDeletingTransaction(transaction)
  }

  function markTransactionUpdatedToday(transaction: DisplayTransaction) {
    const updatedAt = localDateString(new Date())
    updateData((current) => ({
      ...current,
      transactions: current.transactions.map((entry) =>
        entry.id === transaction.id ? { ...entry, updatedAt } : entry,
      ),
    }))
    announce('תאריך העדכון עודכן להיום.')
  }

  function deleteSingleTransaction() {
    if (!deletingTransaction) return
    updateData((current) => ({
      ...current,
      transactions: current.transactions.filter((entry) => entry.id !== deletingTransaction.id),
    }))
    setDeletingTransaction(null)
    announce('התנועה נמחקה.')
  }

  function deleteRecurringFromMonth() {
    if (!deletingTransaction) return
    updateData((current) => ({
      ...current,
      transactions: applyRecurringDeleteFromMonth(
        current.transactions,
        deletingTransaction,
        selectedMonth,
      ),
    }))
    setDeletingTransaction(null)
    announce(`התנועה נמחקה החל מחודש ${monthLabel(selectedMonth)}.`)
  }

  function deleteEntireRecurringSeries() {
    if (!deletingTransaction) return
    const seriesId = deletingTransaction.seriesId ?? deletingTransaction.id
    updateData((current) => ({
      ...current,
      transactions: current.transactions.filter(
        (entry) => entry.id !== deletingTransaction.id && entry.seriesId !== seriesId,
      ),
    }))
    setDeletingTransaction(null)
    announce('כל הופעות התנועה החוזרת נמחקו.')
  }

  function categoriesForType(type: TransactionType): string[] {
    return type === 'income'
      ? [...DEFAULT_CATEGORIES.income, ...data.customCategories.income]
      : legacyExpenseCategories
  }

  function addCustomCategory(type: TransactionType, rawName: string): boolean {
    const name = rawName.trim()
    if (!name) return false
    const existing = categoriesForType(type)
    if (existing.some((category) => category.toLocaleLowerCase('he') === name.toLocaleLowerCase('he'))) {
      announce('הקטגוריה הזו כבר קיימת.', 'error')
      return false
    }
    updateData((current) => ({
      ...current,
      customCategories: {
        ...current.customCategories,
        [type]: [...current.customCategories[type], name],
      },
    }))
    announce('הקטגוריה נוספה.')
    return true
  }

  function addCustomExpenseCategory(rawMainCategory: string, rawSubcategory: string): boolean {
    const mainCategory = rawMainCategory.trim()
    const subcategory = rawSubcategory.trim()
    if (!mainCategory || !subcategory) return false
    const groups = getExpenseCategoryGroups(data.customExpenseCategories)
    const existingGroup = groups.find(
      (group) => group.name.toLocaleLowerCase('he') === mainCategory.toLocaleLowerCase('he'),
    )
    if (existingGroup?.subcategories.some(
      (existing) => existing.toLocaleLowerCase('he') === subcategory.toLocaleLowerCase('he'),
    )) {
      announce('תת-הקטגוריה הזו כבר קיימת.', 'error')
      return false
    }
    const canonicalMainCategory = existingGroup?.name ?? mainCategory

    updateData((current) => {
      const customGroup = current.customExpenseCategories.find((group) => group.name === canonicalMainCategory)
      return {
        ...current,
        customExpenseCategories: customGroup
          ? current.customExpenseCategories.map((group) =>
              group.name === canonicalMainCategory
                ? { ...group, subcategories: [...group.subcategories, subcategory] }
                : group,
            )
          : [...current.customExpenseCategories, { name: canonicalMainCategory, subcategories: [subcategory] }],
      }
    })
    announce('תת-הקטגוריה נוספה.')
    return true
  }

  function saveBudget(category: string | null, limit: number) {
    const month = monthKey(selectedMonth)
    updateData((current) => {
      const exists = current.budgets.some((budget) => budget.month === month && budget.category === category)
      return {
        ...current,
        budgets: exists
          ? current.budgets.map((budget) =>
              budget.month === month && budget.category === category ? { ...budget, limit } : budget,
            )
          : [...current.budgets, { id: makeId(), month, category, limit }],
      }
    })
    announce('יעד התקציב נשמר.')
  }

  function removeBudget(id: string) {
    updateData((current) => ({
      ...current,
      budgets: current.budgets.filter((budget) => budget.id !== id),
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
          <nav className="primary-navigation" aria-label="ניווט ראשי">
            <button
              className={activeView === 'budget' ? 'primary-navigation-button active' : 'primary-navigation-button'}
              type="button"
              aria-current={activeView === 'budget' ? 'page' : undefined}
              onClick={() => setActiveView('budget')}
            >
              תקציב
            </button>
            <button
              className={activeView === 'pension' ? 'primary-navigation-button active' : 'primary-navigation-button'}
              type="button"
              aria-current={activeView === 'pension' ? 'page' : undefined}
              onClick={() => setActiveView('pension')}
            >
              מוצרים פנסיוניים
            </button>
          </nav>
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
                  backupFileName(),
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
        {activeView === 'budget' ? (
          <>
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

        <SummaryCards
          income={totalIncome}
          expenses={totalExpenses}
          investments={totalInvestments}
          balance={netBalance}
          savingsRate={savingsRate}
          incomeCount={monthTransactions.filter((entry) => entry.type === 'income').length}
          expenseCount={monthTransactions.filter((entry) => entry.type === 'expense' && !entry.isInvestment).length}
          investmentCount={monthTransactions.filter((entry) => entry.type === 'expense' && entry.isInvestment).length}
        />

        <Suspense
          fallback={
            <section className="charts-grid" aria-label="טוענים גרפים">
              <div className="panel chart-panel" />
              <div className="panel chart-panel" />
            </section>
          }
        >
          <DashboardCharts
            key={monthKey(selectedMonth)}
            categoryTotals={categoryTotals}
            totalExpenses={totalExpenses}
            trends={trends}
          />
        </Suspense>

        <BudgetPanel
          budgets={monthBudgets}
          transactions={monthTransactions}
          categories={expenseCategoryOptions}
          onSave={saveBudget}
          onRemove={removeBudget}
          onError={(message) => announce(message, 'error')}
        />

        <TransactionsPanel
          transactions={monthTransactions}
          allTransactions={data.transactions}
          expenseCategories={expenseCategoryGroups}
          legacyExpenseCategories={legacyExpenseCategories}
          incomeCategories={incomeCategories}
          selectedMonth={selectedMonth}
          onCreate={openNewTransaction}
          onEdit={openEditTransaction}
          onDelete={deleteTransaction}
          onMarkUpdated={markTransactionUpdatedToday}
        />

        <footer className="app-footer">
          <span>הנתונים שלכם נשמרים באופן פרטי במכשיר הזה</span>
          <button
            type="button"
            className="text-button"
            onClick={() => setSelectedMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}
          >
            חזרה לחודש הנוכחי
          </button>
        </footer>
          </>
        ) : (
          <StudyFundsPanel
            funds={data.studyFunds}
            pensionFunds={data.pensionFunds}
            providentFunds={data.providentFunds}
            investmentProvidentFunds={data.investmentProvidentFunds}
            childSavingsAccounts={data.childSavingsAccounts}
            onSave={savePensionProduct}
            onDelete={deletePensionProduct}
          />
        )}
      </main>

      {showForm && (
        <TransactionModal
          key={editingTransaction?.id ?? 'new'}
          transaction={editingTransaction}
          occurrenceDate={editingOccurrenceDate}
          categories={data.customCategories}
          expenseCategories={expenseCategoryGroups}
          onClose={() => setShowForm(false)}
          onSave={saveTransaction}
          onAddCategory={addCustomCategory}
          onAddExpenseCategory={addCustomExpenseCategory}
          onError={(message) => announce(message, 'error')}
        />
      )}
      {deletingTransaction && (
        <DeleteTransactionDialog
          transaction={deletingTransaction}
          monthLabel={monthLabel(selectedMonth)}
          onClose={() => setDeletingTransaction(null)}
          onDeleteSingle={deleteSingleTransaction}
          onDeleteFromMonth={deleteRecurringFromMonth}
          onDeleteEntireSeries={deleteEntireRecurringSeries}
        />
      )}
    </div>
  )
}

export default App
