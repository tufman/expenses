import { useState } from 'react'
import type { FormEvent } from 'react'
import { DEFAULT_CATEGORIES, localDateString } from '../data'
import type { Transaction, TransactionType } from '../types'
import { Icon } from './Icons'

interface TransactionForm {
  type: TransactionType
  amount: string
  category: string
  date: string
  description: string
  recurring: boolean
}

interface TransactionModalProps {
  transaction: Transaction | null
  occurrenceDate: string | null
  categories: Record<TransactionType, string[]>
  onClose: () => void
  onSave: (transaction: Omit<Transaction, 'id'>) => void
  onAddCategory: (type: TransactionType, name: string) => boolean
  onError: (message: string) => void
}

function emptyForm(type: TransactionType = 'expense'): TransactionForm {
  return {
    type,
    amount: '',
    category: DEFAULT_CATEGORIES[type][0],
    date: localDateString(new Date()),
    description: '',
    recurring: false,
  }
}

function initialForm(transaction: Transaction | null, occurrenceDate: string | null): TransactionForm {
  if (!transaction) return emptyForm()
  return {
    type: transaction.type,
    amount: (transaction.amount / 100).toFixed(2),
    category: transaction.category,
    date: occurrenceDate ?? transaction.date,
    description: transaction.description,
    recurring: transaction.recurring,
  }
}

export default function TransactionModal({
  transaction,
  occurrenceDate,
  categories,
  onClose,
  onSave,
  onAddCategory,
  onError,
}: TransactionModalProps) {
  const [form, setForm] = useState(() => initialForm(transaction, occurrenceDate))
  const [categoryDraft, setCategoryDraft] = useState('')
  const [showCategoryInput, setShowCategoryInput] = useState(false)
  const isEditing = transaction !== null

  function getCategories(type: TransactionType) {
    return [...DEFAULT_CATEGORIES[type], ...categories[type]]
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amountValue = Number(form.amount)
    const amount = Math.round(amountValue * 100)
    if (!Number.isFinite(amountValue) || amount <= 0 || !Number.isSafeInteger(amount)) {
      onError('יש להזין סכום חיובי ותקין.')
      return
    }
    if (!form.category || !form.date) {
      onError('יש לבחור קטגוריה ותאריך.')
      return
    }
    onSave({
      type: form.type,
      amount,
      category: form.category,
      date: form.date,
      description: form.description.trim(),
      recurring: form.recurring,
    })
  }

  function addCategory() {
    const name = categoryDraft.trim()
    if (!name || !onAddCategory(form.type, name)) return
    setForm((current) => ({ ...current, category: name }))
    setCategoryDraft('')
    setShowCategoryInput(false)
  }

  function changeType(type: TransactionType) {
    setForm((current) => ({
      ...current,
      type,
      category: getCategories(type)[0] ?? '',
    }))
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
            <label className="form-field">
              <span>קטגוריה <b>*</b></span>
              <select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} required>
                {getCategories(form.type).map((category) => <option value={category} key={category}>{category}</option>)}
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
                onKeyDown={(event) => event.key === 'Enter' && (event.preventDefault(), addCategory())}
                placeholder="שם הקטגוריה"
                aria-label="שם הקטגוריה החדשה"
              />
              <button className="button button-secondary" type="button" onClick={addCategory}>הוספה</button>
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
