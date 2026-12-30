import { useState } from 'react'
import type { FormEvent } from 'react'
import type { StudyFund, StudyFundInput } from '../types'
import { Icon } from './Icons'

interface StudyFundModalProps {
  fund: StudyFund | null
  initiallyActive: boolean
  activeSelectionLocked: boolean
  onClose: () => void
  onSave: (values: StudyFundInput, isActive: boolean) => void
}

interface FundForm {
  name: string
  fundNumber: string
  managingBody: string
  accountHolder: string
  balance: string
  managementFee: string
  eligibilityDate: string
}

function parseHundredths(value: string, maximum: number): number | null {
  const trimmed = value.trim()
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(trimmed)) return null

  const parsed = Number(trimmed)
  const hundredths = Math.round(parsed * 100)
  return Number.isSafeInteger(hundredths) && parsed <= maximum ? hundredths : null
}

function initialForm(fund: StudyFund | null): FundForm {
  return {
    name: fund?.name ?? '',
    fundNumber: fund?.fundNumber ?? '',
    managingBody: fund?.managingBody ?? '',
    accountHolder: fund?.accountHolder ?? '',
    balance: fund ? (fund.balanceAgorot / 100).toFixed(2) : '',
    managementFee: fund ? (fund.managementFeeBasisPoints / 100).toFixed(2) : '',
    eligibilityDate: fund?.eligibilityDate ?? '',
  }
}

export default function StudyFundModal({
  fund,
  initiallyActive,
  activeSelectionLocked,
  onClose,
  onSave,
}: StudyFundModalProps) {
  const [form, setForm] = useState(() => initialForm(fund))
  const [isActive, setIsActive] = useState(initiallyActive)
  const [error, setError] = useState<string | null>(null)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      !form.name.trim() ||
      !form.fundNumber.trim() ||
      !form.managingBody.trim() ||
      !form.accountHolder.trim()
    ) {
      setError('יש למלא את כל פרטי הקרן.')
      return
    }
    const balanceAgorot = parseHundredths(form.balance, Number.MAX_SAFE_INTEGER / 100)
    const managementFeeBasisPoints = parseHundredths(form.managementFee, 100)
    if (balanceAgorot === null) {
      setError('יש להזין סכום תקין בשקלים, עד שתי ספרות אחרי הנקודה.')
      return
    }
    if (managementFeeBasisPoints === null) {
      setError('דמי הניהול צריכים להיות בין 0% ל־100%, עד שתי ספרות אחרי הנקודה.')
      return
    }
    if (!form.eligibilityDate) {
      setError('יש לבחור מועד זכאות.')
      return
    }

    onSave({
      name: form.name.trim(),
      fundNumber: form.fundNumber.trim(),
      managingBody: form.managingBody.trim(),
      accountHolder: form.accountHolder.trim(),
      balanceAgorot,
      managementFeeBasisPoints,
      eligibilityDate: form.eligibilityDate,
    }, isActive)
  }

  return (
    <div
      className="modal-backdrop"
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="transaction-modal study-fund-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="study-fund-modal-title"
      >
        <div className="modal-heading">
          <div>
            <h2 id="study-fund-modal-title">{fund ? 'עריכת קרן השתלמות' : 'הוספת קרן השתלמות'}</h2>
            <p>פרטי הקרן כפי שהם מופיעים בדוח העדכני.</p>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="סגירת הטופס">
            <Icon name="x" />
          </button>
        </div>
        <form className="study-fund-form" onSubmit={submit}>
          <label className="form-field">
            <span>שם הקרן <b>*</b></span>
            <input
              autoFocus
              required
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            />
          </label>
          <label className="form-field">
            <span>מספר הקרן <b>*</b></span>
            <input
              required
              value={form.fundNumber}
              onChange={(event) => setForm((current) => ({ ...current, fundNumber: event.target.value }))}
            />
          </label>
          <label className="form-field">
            <span>הגוף המנהל <b>*</b></span>
            <input
              required
              value={form.managingBody}
              onChange={(event) => setForm((current) => ({ ...current, managingBody: event.target.value }))}
            />
          </label>
          <label className="form-field">
            <span>שם בעל החשבון <b>*</b></span>
            <input
              required
              value={form.accountHolder}
              onChange={(event) => setForm((current) => ({ ...current, accountHolder: event.target.value }))}
            />
          </label>
          <label className="form-field">
            <span>סכום (₪) <b>*</b></span>
            <input
              required
              inputMode="decimal"
              type="text"
              value={form.balance}
              onChange={(event) => setForm((current) => ({ ...current, balance: event.target.value }))}
            />
          </label>
          <label className="form-field">
            <span>דמי ניהול מההפקדה (% בשנה) <b>*</b></span>
            <input
              required
              inputMode="decimal"
              type="text"
              value={form.managementFee}
              onChange={(event) => setForm((current) => ({ ...current, managementFee: event.target.value }))}
            />
          </label>
          <label className="form-field">
            <span>מועד זכאות <b>*</b></span>
            <input
              required
              type="date"
              value={form.eligibilityDate}
              onChange={(event) => setForm((current) => ({ ...current, eligibilityDate: event.target.value }))}
            />
          </label>
          <label className="checkbox-field study-fund-active-field">
            <input
              type="checkbox"
              checked={isActive}
              disabled={activeSelectionLocked}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            <span className="custom-checkbox"><Icon name="check" size={13} /></span>
            <span>
              <strong>סימון כקרן הפעילה</strong>
              <small>
                {activeSelectionLocked
                  ? 'חייבת להיות קרן אחת פעילה; כדי להחליף אותה, סמנו קרן אחרת.'
                  : 'הבחירה תעביר את הסימון לקרן זו.'}
              </small>
            </span>
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button className="button button-primary modal-submit" type="submit">
              <Icon name="check" size={17} />
              שמירת קרן
            </button>
            <button className="button button-quiet" type="button" onClick={onClose}>ביטול</button>
          </div>
        </form>
      </section>
    </div>
  )
}
