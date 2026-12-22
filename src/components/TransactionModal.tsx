import { useState } from 'react'
import type { FormEvent } from 'react'
import { DEFAULT_CATEGORIES, localDateString } from '../data'
import type { ExpenseCategoryGroup, ExpensePaymentMethod, Transaction, TransactionType } from '../types'
import { Icon } from './Icons'

const LEGACY_CATEGORY_GROUP = '__legacy__'
const ADD_CATEGORY_GROUP = '__add_category__'

interface TransactionForm {
  type: TransactionType
  amount: string
  category: string
  mainCategory: string
  subcategory: string
  paymentMethod: ExpensePaymentMethod | ''
  date: string
  description: string
  recurring: boolean
}

interface TransactionModalProps {
  transaction: Transaction | null
  occurrenceDate: string | null
  categories: Record<TransactionType, string[]>
  expenseCategories: ExpenseCategoryGroup[]
  onClose: () => void
  onSave: (transaction: Omit<Transaction, 'id'>) => void
  onAddCategory: (type: TransactionType, name: string) => boolean
  onAddExpenseCategory: (mainCategory: string, subcategory: string) => boolean
  onError: (message: string) => void
}

function emptyForm(
  type: TransactionType,
  expenseCategories: ExpenseCategoryGroup[],
  incomeCategories: string[],
): TransactionForm {
  const firstGroup = expenseCategories[0]
  const firstSubcategory = firstGroup?.subcategories[0] ?? ''
  return {
    type,
    amount: '',
    category: type === 'expense' ? firstSubcategory : incomeCategories[0] ?? '',
    mainCategory: type === 'expense' ? firstGroup?.name ?? '' : '',
    subcategory: type === 'expense' ? firstSubcategory : '',
    paymentMethod: type === 'expense' ? 'credit' : '',
    date: localDateString(new Date()),
    description: '',
    recurring: type === 'expense',
  }
}

function initialForm(
  transaction: Transaction | null,
  occurrenceDate: string | null,
  expenseCategories: ExpenseCategoryGroup[],
  incomeCategories: string[],
): TransactionForm {
  if (!transaction) return emptyForm('expense', expenseCategories, incomeCategories)
  return {
    type: transaction.type,
    amount: (transaction.amount / 100).toFixed(2),
    category: transaction.category,
    mainCategory: transaction.type !== 'expense'
      ? ''
      : transaction.mainCategory ?? LEGACY_CATEGORY_GROUP,
    subcategory: transaction.type !== 'expense'
      ? ''
      : transaction.subcategory ?? transaction.category,
    paymentMethod: transaction.type === 'expense' ? transaction.paymentMethod ?? '' : '',
    date: occurrenceDate ?? transaction.date,
    description: transaction.description,
    recurring: transaction.recurring,
  }
}

export default function TransactionModal({
  transaction,
  occurrenceDate,
  categories,
  expenseCategories,
  onClose,
  onSave,
  onAddCategory,
  onAddExpenseCategory,
  onError,
}: TransactionModalProps) {
  const [form, setForm] = useState(() =>
    initialForm(transaction, occurrenceDate, expenseCategories, [...DEFAULT_CATEGORIES.income, ...categories.income]),
  )
  const [categoryDraft, setCategoryDraft] = useState('')
  const [expenseMainSelection, setExpenseMainSelection] = useState(
    transaction?.mainCategory ?? expenseCategories[0]?.name ?? ADD_CATEGORY_GROUP,
  )
  const [expenseMainDraft, setExpenseMainDraft] = useState('')
  const [expenseSubcategoryDraft, setExpenseSubcategoryDraft] = useState('')
  const [showCategoryInput, setShowCategoryInput] = useState(false)
  const isEditing = transaction !== null

  const legacySubcategories = [
    ...new Set([
      ...categories.expense,
      ...(transaction?.type === 'expense' && !transaction.mainCategory ? [transaction.category] : []),
    ]),
  ]
  const availableExpenseCategories = legacySubcategories.length
    ? [{ name: LEGACY_CATEGORY_GROUP, subcategories: legacySubcategories }, ...expenseCategories]
    : expenseCategories

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amountValue = Number(form.amount)
    const amount = Math.round(amountValue * 100)
    if (!Number.isFinite(amountValue) || amount <= 0 || !Number.isSafeInteger(amount)) {
      onError('יש להזין סכום חיובי ותקין.')
      return
    }
    if (form.type === 'expense' && !form.paymentMethod) {
      onError('יש לבחור אמצעי תשלום להוצאה.')
      return
    }
    if (
      !form.date ||
      (form.type === 'income' && !form.category) ||
      (form.type === 'expense' &&
        (form.mainCategory === LEGACY_CATEGORY_GROUP ? !form.subcategory : !form.mainCategory || !form.subcategory))
    ) {
      onError('יש לבחור קטגוריה ותאריך.')
      return
    }
    onSave({
      type: form.type,
      amount,
      category: form.type === 'expense' ? form.subcategory : form.category,
      ...(form.type === 'expense' && form.mainCategory !== LEGACY_CATEGORY_GROUP
        ? { mainCategory: form.mainCategory, subcategory: form.subcategory }
        : {}),
      ...(form.type === 'expense' && form.paymentMethod
        ? { paymentMethod: form.paymentMethod }
        : {}),
      date: form.date,
      description: form.description.trim(),
      recurring: form.recurring,
    })
  }

  function addIncomeCategory() {
    const name = categoryDraft.trim()
    if (!name || !onAddCategory('income', name)) return
    setForm((current) => ({ ...current, category: name }))
    setCategoryDraft('')
    setShowCategoryInput(false)
  }

  function addExpenseCategory() {
    const mainCategory = expenseMainSelection === ADD_CATEGORY_GROUP
      ? expenseMainDraft.trim()
      : expenseMainSelection
    const subcategory = expenseSubcategoryDraft.trim()
    if (!mainCategory || !subcategory) {
      onError('יש להזין קטגוריה ראשית ותת-קטגוריה.')
      return
    }
    if (!onAddExpenseCategory(mainCategory, subcategory)) return
    setForm((current) => ({
      ...current,
      category: subcategory,
      mainCategory,
      subcategory,
    }))
    setExpenseMainSelection(mainCategory)
    setExpenseMainDraft('')
    setExpenseSubcategoryDraft('')
    setShowCategoryInput(false)
  }

  function changeType(type: TransactionType) {
    if (type === 'expense') {
      const firstGroup = expenseCategories[0]
      const firstSubcategory = firstGroup?.subcategories[0] ?? ''
      setForm((current) => ({
        ...current,
        type,
        category: firstSubcategory,
        mainCategory: firstGroup?.name ?? '',
        subcategory: firstSubcategory,
        paymentMethod: current.type === 'expense' ? current.paymentMethod : '',
      }))
    } else {
      setForm((current) => ({
        ...current,
        type,
        category: [...DEFAULT_CATEGORIES.income, ...categories.income][0] ?? '',
        mainCategory: '',
        subcategory: '',
        paymentMethod: '',
      }))
    }
  }

  return (
    <div
      className="modal-backdrop"
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-modal-title">
        <div className="modal-heading">
          <div>
            <h2 id="transaction-modal-title">{isEditing ? 'עריכת תנועה' : 'תנועה חדשה'}</h2>
            <p>{isEditing ? 'עדכנו את פרטי התנועה' : 'הוסיפו הכנסה או הוצאה לתקציב'}</p>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="סגירת הטופס">
            <Icon name="x" />
          </button>
        </div>
        <form onSubmit={save}>
          <div className="form-type-toggle" role="group" aria-label="סוג התנועה">
            <button type="button" className={form.type === 'expense' ? 'active expense-tab' : ''} onClick={() => changeType('expense')}>
              הוצאה
            </button>
            <button type="button" className={form.type === 'income' ? 'active income-tab' : ''} onClick={() => changeType('income')}>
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
            {form.type === 'expense' ? (
              <div className="expense-category-fields">
                <label className="form-field">
                  <span>קטגוריה ראשית <b>*</b></span>
                  <select
                    value={form.mainCategory}
                    onChange={(event) => {
                      const mainCategory = event.target.value
                      const subcategory = availableExpenseCategories.find((group) => group.name === mainCategory)?.subcategories[0] ?? ''
                      setForm((current) => ({ ...current, mainCategory, subcategory, category: subcategory }))
                      setExpenseMainSelection(mainCategory)
                    }}
                    required
                  >
                    {availableExpenseCategories.map((group) => (
                      <option value={group.name} key={group.name}>
                        {group.name === LEGACY_CATEGORY_GROUP ? 'קטגוריה קיימת' : group.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>תת-קטגוריה <b>*</b></span>
                  <select
                    value={form.subcategory}
                    onChange={(event) => setForm((current) => ({
                      ...current,
                      category: event.target.value,
                      subcategory: event.target.value,
                    }))}
                    required
                  >
                    {(availableExpenseCategories.find((group) => group.name === form.mainCategory)?.subcategories ?? []).map((subcategory) => (
                      <option value={subcategory} key={subcategory}>{subcategory}</option>
                    ))}
                  </select>
                </label>
              </div>
            ) : (
              <label className="form-field">
                <span>קטגוריה <b>*</b></span>
                <select
                  value={form.category}
                  onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
                  required
                >
                  {[...DEFAULT_CATEGORIES.income, ...categories.income].map((category) => (
                    <option value={category} key={category}>{category}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="form-field">
              <span>תאריך <b>*</b></span>
              <input type="date" value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))} required />
            </label>
          </div>
          {form.type === 'expense' && (
            <label className="form-field">
              <span>אמצעי תשלום <b>*</b></span>
              <select
                value={form.paymentMethod}
                onChange={(event) => {
                  const value = event.target.value
                  if (value === '' || value === 'cash' || value === 'credit') {
                    setForm((current) => ({ ...current, paymentMethod: value }))
                  }
                }}
                required
              >
                <option value="">בחירת אמצעי תשלום</option>
                <option value="cash">מזומן</option>
                <option value="credit">אשראי</option>
              </select>
            </label>
          )}
          {form.type === 'expense' ? (
            <>
              <button className="add-category-toggle" type="button" onClick={() => setShowCategoryInput((current) => !current)}>
                <Icon name="plus" size={15} />
                הוספת קטגוריה או תת-קטגוריה
              </button>
              {showCategoryInput && (
                <div className="expense-category-creator">
                  <label className="form-field">
                    <span>קטגוריה ראשית</span>
                    <select
                      value={expenseMainSelection}
                      onChange={(event) => setExpenseMainSelection(event.target.value)}
                    >
                      {expenseCategories.map((group) => <option value={group.name} key={group.name}>{group.name}</option>)}
                      <option value={ADD_CATEGORY_GROUP}>קטגוריה ראשית חדשה</option>
                    </select>
                  </label>
                  {expenseMainSelection === ADD_CATEGORY_GROUP && (
                    <label className="form-field">
                      <span>שם הקטגוריה הראשית</span>
                      <input
                        value={expenseMainDraft}
                        onChange={(event) => setExpenseMainDraft(event.target.value)}
                        placeholder="למשל: רכב"
                        aria-label="שם הקטגוריה הראשית החדשה"
                      />
                    </label>
                  )}
                  <label className="form-field">
                    <span>תת-קטגוריה</span>
                    <input
                      value={expenseSubcategoryDraft}
                      onChange={(event) => setExpenseSubcategoryDraft(event.target.value)}
                      onKeyDown={(event) => event.key === 'Enter' && (event.preventDefault(), addExpenseCategory())}
                      placeholder="למשל: ביטוח רכב"
                      aria-label="שם תת-הקטגוריה החדשה"
                    />
                  </label>
                  <button className="button button-secondary" type="button" onClick={addExpenseCategory}>הוספה</button>
                </div>
              )}
            </>
          ) : (
            <>
              <button className="add-category-toggle" type="button" onClick={() => setShowCategoryInput((current) => !current)}>
                <Icon name="plus" size={15} />
                הוספת קטגוריה חדשה
              </button>
              {showCategoryInput && (
                <div className="new-category-row">
                  <input
                    value={categoryDraft}
                    onChange={(event) => setCategoryDraft(event.target.value)}
                    onKeyDown={(event) => event.key === 'Enter' && (event.preventDefault(), addIncomeCategory())}
                    placeholder="שם הקטגוריה"
                    aria-label="שם הקטגוריה החדשה"
                  />
                  <button className="button button-secondary" type="button" onClick={addIncomeCategory}>הוספה</button>
                </div>
              )}
            </>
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
          {isEditing && form.recurring && (
            <p className="recurring-note">השינוי יחול מהחודש הנבחר והלאה; חודשים קודמים יישארו ללא שינוי.</p>
          )}
          <div className="modal-actions">
            <button className="button button-primary modal-submit" type="submit">
              <Icon name={isEditing ? 'check' : 'plus'} size={17} />
              {isEditing ? 'שמירת שינויים' : 'הוספת תנועה'}
            </button>
            <button className="button button-quiet" type="button" onClick={onClose}>ביטול</button>
          </div>
        </form>
      </section>
    </div>
  )
}
