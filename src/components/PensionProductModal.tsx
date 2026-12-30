import { useState } from 'react'
import type { FormEvent } from 'react'
import type {
  PensionProductKind,
  PensionProductRecord,
  PensionProductSubmission,
} from '../types'
import { Icon } from './Icons'

interface PensionProductModalProps {
  product: PensionProductRecord | null
  initialKind: PensionProductKind
  initiallyActive: boolean
  onClose: () => void
  onSave: (submission: PensionProductSubmission) => void
}

interface ProductForm {
  name: string
  fundNumber: string
  managingBody: string
  accountHolder: string
  balance: string
  managementFee: string
  eligibilityDate: string
  notes: string
  monthlyDeposit: string
  managementFeeDeposit: string
  managementFeeSavings: string
  determiningSalary: string
  employeeBenefits: string
  employerBenefits: string
  severancePay: string
}

function parseHundredths(value: string, maximum: number): number | null {
  const trimmed = value.trim()
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(trimmed)) return null

  const parsed = Number(trimmed)
  const hundredths = Math.round(parsed * 100)
  return Number.isSafeInteger(hundredths) && parsed <= maximum ? hundredths : null
}

function initialForm(product: PensionProductRecord | null): ProductForm {
  const fund = product?.fund
  const fundWithDetails =
    product && product.kind !== 'childSavings' ? product.fund : null
  const managementFee =
    product?.kind === 'studyFund'
      ? product.fund.managementFeeBasisPoints
      : product?.kind === 'providentFund' || product?.kind === 'investmentProvidentFund'
        ? product.fund.managementFeeBasisPoints
        : null
  return {
    name: fundWithDetails?.name ?? '',
    fundNumber: fund?.fundNumber ?? '',
    managingBody:
      product?.kind === 'childSavings'
        ? product.fund.managingBody
        : fundWithDetails?.managingBody ?? '',
    accountHolder: fund?.accountHolder ?? '',
    balance: fund ? (fund.balanceAgorot / 100).toFixed(2) : '',
    managementFee: typeof managementFee === 'number' ? (managementFee / 100).toFixed(2) : '',
    eligibilityDate:
      product?.kind === 'studyFund' || product?.kind === 'providentFund'
        ? product.fund.eligibilityDate ?? ''
        : '',
    notes:
      product?.kind === 'providentFund' || product?.kind === 'childSavings'
        ? product.fund.notes
        : '',
    monthlyDeposit:
      product?.kind === 'investmentProvidentFund' && product.fund.monthlyDepositAgorot !== null
        ? (product.fund.monthlyDepositAgorot / 100).toFixed(2)
        : '',
    managementFeeDeposit:
      product?.kind === 'pensionFund'
        ? (product.fund.managementFeeDepositBasisPoints / 100).toFixed(2)
        : '',
    managementFeeSavings:
      product?.kind === 'pensionFund'
        ? (product.fund.managementFeeSavingsBasisPoints / 100).toFixed(2)
        : '',
    determiningSalary:
      product?.kind === 'pensionFund'
        ? (product.fund.determiningSalaryAgorot / 100).toFixed(2)
        : '',
    employeeBenefits:
      product?.kind === 'pensionFund'
        ? (product.fund.employeeBenefitsAgorot / 100).toFixed(2)
        : '',
    employerBenefits:
      product?.kind === 'pensionFund'
        ? (product.fund.employerBenefitsAgorot / 100).toFixed(2)
        : '',
    severancePay:
      product?.kind === 'pensionFund'
        ? (product.fund.severancePayAgorot / 100).toFixed(2)
        : '',
  }
}

export default function PensionProductModal({
  product,
  initialKind,
  initiallyActive,
  onClose,
  onSave,
}: PensionProductModalProps) {
  const [kind, setKind] = useState<PensionProductKind>(product?.kind ?? initialKind)
  const [form, setForm] = useState(() => initialForm(product))
  const [isActive, setIsActive] = useState(
    product?.kind === 'studyFund' ? product.fund.isActive : initiallyActive,
  )
  const [error, setError] = useState<string | null>(null)
  const isStudyFund = kind === 'studyFund'
  const isProvidentFund = kind === 'providentFund'
  const isInvestmentProvidentFund = kind === 'investmentProvidentFund'
  const isPensionFund = kind === 'pensionFund'
  const isChildSavings = kind === 'childSavings'
  const productName = isStudyFund
    ? 'קרן השתלמות'
    : isProvidentFund
      ? 'קופת גמל'
      : isInvestmentProvidentFund
        ? 'קופת גמל להשקעה'
        : isPensionFund
          ? 'קרן פנסיה'
          : 'חיסכון לכל ילד'

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      !form.accountHolder.trim()
      || !form.fundNumber.trim()
      || !form.managingBody.trim()
      || (!isChildSavings && !form.name.trim())
    ) {
      setError('יש למלא את כל פרטי המוצר.')
      return
    }

    const balanceAgorot = parseHundredths(form.balance, Number.MAX_SAFE_INTEGER / 100)
    if (balanceAgorot === null) {
      setError('יש להזין סכום תקין בשקלים, עד שתי ספרות אחרי הנקודה.')
      return
    }

    if (isChildSavings) {
      onSave({
        kind: 'childSavings',
        existingFund: product?.kind === 'childSavings' ? product.fund : null,
        values: {
          accountHolder: form.accountHolder.trim(),
          fundNumber: form.fundNumber.trim(),
          managingBody: form.managingBody.trim(),
          balanceAgorot,
          notes: form.notes.trim(),
        },
      })
      return
    }

    const managementFeeInput = form.managementFee.trim()
    const managementFeeBasisPoints = managementFeeInput
      ? parseHundredths(managementFeeInput, 100)
      : null
    const commonValues = {
      name: form.name.trim(),
      fundNumber: form.fundNumber.trim(),
      managingBody: form.managingBody.trim(),
      accountHolder: form.accountHolder.trim(),
      balanceAgorot,
    }

    if (isPensionFund) {
      const managementFeeDepositBasisPoints = parseHundredths(form.managementFeeDeposit, 100)
      const managementFeeSavingsBasisPoints = parseHundredths(form.managementFeeSavings, 100)
      const determiningSalaryAgorot = parseHundredths(
        form.determiningSalary,
        Number.MAX_SAFE_INTEGER / 100,
      )
      const employeeBenefitsAgorot = parseHundredths(
        form.employeeBenefits,
        Number.MAX_SAFE_INTEGER / 100,
      )
      const employerBenefitsAgorot = parseHundredths(
        form.employerBenefits,
        Number.MAX_SAFE_INTEGER / 100,
      )
      const severancePayAgorot = parseHundredths(
        form.severancePay,
        Number.MAX_SAFE_INTEGER / 100,
      )
      if (
        managementFeeDepositBasisPoints === null ||
        managementFeeSavingsBasisPoints === null ||
        determiningSalaryAgorot === null ||
        employeeBenefitsAgorot === null ||
        employerBenefitsAgorot === null ||
        severancePayAgorot === null
      ) {
        setError('יש להזין סכומים תקינים ועד שתי ספרות אחרי הנקודה; דמי הניהול צריכים להיות בין 0% ל־100%.')
        return
      }

      onSave({
        kind: 'pensionFund',
        existingFund: product?.kind === 'pensionFund' ? product.fund : null,
        values: {
          ...commonValues,
          managementFeeDepositBasisPoints,
          managementFeeSavingsBasisPoints,
          determiningSalaryAgorot,
          employeeBenefitsAgorot,
          employerBenefitsAgorot,
          severancePayAgorot,
        },
      })
      return
    }

    if (isStudyFund) {
      if (managementFeeBasisPoints === null) {
        setError('דמי הניהול צריכים להיות בין 0% ל־100%, עד שתי ספרות אחרי הנקודה.')
        return
      }
      if (!form.eligibilityDate) {
        setError('יש לבחור מועד זכאות.')
        return
      }
      onSave({
        kind: 'studyFund',
        existingFund: product?.kind === 'studyFund' ? product.fund : null,
        values: {
          ...commonValues,
          managementFeeBasisPoints,
          eligibilityDate: form.eligibilityDate,
          isActive,
        },
      })
      return
    }

    if (isProvidentFund) {
      if (managementFeeInput && managementFeeBasisPoints === null) {
        setError('דמי הניהול צריכים להיות בין 0% ל־100%, עד שתי ספרות אחרי הנקודה.')
        return
      }

      onSave({
        kind: 'providentFund',
        existingFund: product?.kind === 'providentFund' ? product.fund : null,
        values: {
          ...commonValues,
          managementFeeBasisPoints,
          eligibilityDate: form.eligibilityDate || null,
          notes: form.notes.trim(),
        },
      })
      return
    }

    if (managementFeeInput && managementFeeBasisPoints === null) {
      setError('דמי הניהול צריכים להיות בין 0% ל־100%, עד שתי ספרות אחרי הנקודה.')
      return
    }
    const monthlyDepositInput = form.monthlyDeposit.trim()
    const monthlyDepositAgorot = monthlyDepositInput
      ? parseHundredths(monthlyDepositInput, Number.MAX_SAFE_INTEGER / 100)
      : null
    if (monthlyDepositInput && monthlyDepositAgorot === null) {
      setError('יש להזין הפקדה חודשית תקינה בשקלים, עד שתי ספרות אחרי הנקודה.')
      return
    }

    onSave({
      kind: 'investmentProvidentFund',
      existingFund:
        product?.kind === 'investmentProvidentFund' ? product.fund : null,
      values: {
        ...commonValues,
        monthlyDepositAgorot,
        managementFeeBasisPoints,
      },
    })
  }

  return (
    <div
      className="modal-backdrop"
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="transaction-modal pension-product-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pension-product-modal-title"
      >
        <div className="modal-heading">
          <div>
            <h2 id="pension-product-modal-title">
              {product ? `עריכת ${productName}` : `הוספת ${productName}`}
            </h2>
            <p>פרטי המוצר כפי שהם מופיעים בדוח העדכני.</p>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="סגירת הטופס">
            <Icon name="x" />
          </button>
        </div>
        <form className="pension-product-form" onSubmit={submit}>
          <label className="form-field pension-product-type">
            <span>סוג מוצר</span>
            <select
              value={kind}
              disabled={product !== null}
              onChange={(event) => setKind(event.target.value as PensionProductKind)}
            >
              <option value="studyFund">קרן השתלמות</option>
              <option value="pensionFund">קרן פנסיה</option>
              <option value="providentFund">קופת גמל</option>
              <option value="investmentProvidentFund">קופת גמל להשקעה</option>
              <option value="childSavings">חיסכון לכל ילד</option>
            </select>
          </label>
          {!isChildSavings && (
            <label className="form-field">
              <span>שם {isStudyFund || isPensionFund ? 'הקרן' : 'הקופה'} <b>*</b></span>
              <input
                autoFocus
                required
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              />
            </label>
          )}
          <label className="form-field">
            <span>
              {isChildSavings
                ? 'מספר קופה/עמית'
                : `מספר ${isStudyFund || isPensionFund ? 'הקרן' : 'הקופה'}`} <b>*</b>
            </span>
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
          {!isChildSavings && !isPensionFund && (
            <label className="form-field">
              <span>
                {isStudyFund ? 'דמי ניהול מההפקדה (% בשנה)' : 'דמי ניהול (% בשנה)'}
                {isStudyFund && <b> *</b>}
              </span>
              <input
                required={isStudyFund}
                inputMode="decimal"
                type="text"
                value={form.managementFee}
                onChange={(event) => setForm((current) => ({ ...current, managementFee: event.target.value }))}
              />
            </label>
          )}
          {!isInvestmentProvidentFund && !isChildSavings && !isPensionFund && (
            <label className="form-field">
              <span>מועד זכאות {isStudyFund && <b>*</b>}</span>
              <input
                required={isStudyFund}
                type="date"
                value={form.eligibilityDate}
                onChange={(event) => setForm((current) => ({ ...current, eligibilityDate: event.target.value }))}
              />
            </label>
          )}
          {isStudyFund ? (
            <label className="checkbox-field study-fund-active-field">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
              />
              <span className="custom-checkbox"><Icon name="check" size={13} /></span>
              <span>
                <strong>סימון כקרן הפעילה</strong>
                <small>לכל בעל חשבון יכולה להיות קרן פעילה אחת לכל היותר.</small>
              </span>
            </label>
          ) : isPensionFund ? (
            <>
              <label className="form-field">
                <span>דמי ניהול מהפקדה (%) <b>*</b></span>
                <input
                  required
                  inputMode="decimal"
                  type="text"
                  value={form.managementFeeDeposit}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, managementFeeDeposit: event.target.value }))
                  }
                />
              </label>
              <label className="form-field">
                <span>דמי ניהול מחיסכון (%) <b>*</b></span>
                <input
                  required
                  inputMode="decimal"
                  type="text"
                  value={form.managementFeeSavings}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, managementFeeSavings: event.target.value }))
                  }
                />
              </label>
              <label className="form-field">
                <span>סכום משכורת קובעת (₪) <b>*</b></span>
                <input
                  required
                  inputMode="decimal"
                  type="text"
                  value={form.determiningSalary}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, determiningSalary: event.target.value }))
                  }
                />
              </label>
              <label className="form-field">
                <span>תגמולי עובד (₪) <b>*</b></span>
                <input
                  required
                  inputMode="decimal"
                  type="text"
                  value={form.employeeBenefits}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, employeeBenefits: event.target.value }))
                  }
                />
              </label>
              <label className="form-field">
                <span>תגמולי מעסיק (₪) <b>*</b></span>
                <input
                  required
                  inputMode="decimal"
                  type="text"
                  value={form.employerBenefits}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, employerBenefits: event.target.value }))
                  }
                />
              </label>
              <label className="form-field">
                <span>פיצויים (₪) <b>*</b></span>
                <input
                  required
                  inputMode="decimal"
                  type="text"
                  value={form.severancePay}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, severancePay: event.target.value }))
                  }
                />
              </label>
            </>
          ) : isProvidentFund || isChildSavings ? (
            <label className="form-field pension-product-notes">
              <span>טקסט חופשי</span>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              />
            </label>
          ) : (
            <label className="form-field">
              <span>הפקדה חודשית (₪)</span>
              <input
                inputMode="decimal"
                type="text"
                value={form.monthlyDeposit}
                onChange={(event) =>
                  setForm((current) => ({ ...current, monthlyDeposit: event.target.value }))
                }
              />
            </label>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button className="button button-primary modal-submit" type="submit">
              <Icon name="check" size={17} />
              שמירת {productName}
            </button>
            <button className="button button-quiet" type="button" onClick={onClose}>ביטול</button>
          </div>
        </form>
      </section>
    </div>
  )
}
