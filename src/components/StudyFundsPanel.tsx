import { useLayoutEffect, useRef, useState } from 'react'
import type { StudyFund, StudyFundInput } from '../types'
import {
  formatDateWithYear,
  formatMoney,
  getUpdateFreshnessColor,
  getUpdateFreshnessLabel,
} from '../data'
import { Icon } from './Icons'
import StudyFundModal from './StudyFundModal'

interface StudyFundsPanelProps {
  funds: StudyFund[]
  activeFundId: string | null
  onSave: (values: StudyFundInput, existingFund: StudyFund | null, isActive: boolean) => void
  onDelete: (fund: StudyFund, replacementFundId: string | null) => void
  onMarkUpdated: (fund: StudyFund) => void
}

export default function StudyFundsPanel({
  funds,
  activeFundId,
  onSave,
  onDelete,
  onMarkUpdated,
}: StudyFundsPanelProps) {
  const [showForm, setShowForm] = useState(false)
  const [editingFund, setEditingFund] = useState<StudyFund | null>(null)
  const [deletingFund, setDeletingFund] = useState<StudyFund | null>(null)
  const [replacementFundId, setReplacementFundId] = useState('')
  const tableScrollRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const tableScroll = tableScrollRef.current
    if (!tableScroll) return

    const alignToFirstColumn = () => {
      tableScroll.scrollLeft = tableScroll.scrollWidth
    }
    alignToFirstColumn()
    window.addEventListener('resize', alignToFirstColumn)
    return () => window.removeEventListener('resize', alignToFirstColumn)
  }, [funds.length])

  function openCreateForm() {
    setEditingFund(null)
    setShowForm(true)
  }

  function openEditForm(fund: StudyFund) {
    setEditingFund(fund)
    setShowForm(true)
  }

  function saveFund(values: StudyFundInput, isActive: boolean) {
    onSave(values, editingFund, isActive)
    setShowForm(false)
  }

  function openDeleteConfirmation(fund: StudyFund) {
    setReplacementFundId('')
    setDeletingFund(fund)
  }

  const replacementCandidates = deletingFund
    ? funds.filter((fund) => fund.id !== deletingFund.id)
    : []
  const requiresReplacement = deletingFund?.id === activeFundId && replacementCandidates.length > 0

  return (
    <>
      <section className="panel study-funds-panel" aria-labelledby="study-funds-title">
        <div className="study-funds-heading">
          <div>
            <p className="eyebrow">המוצרים הפנסיוניים שלכם</p>
            <h1 id="study-funds-title">קרנות השתלמות</h1>
            <p>תמונת מצב עדכנית של הקרנות והזכאות למשיכה.</p>
          </div>
          <button className="button button-primary" type="button" onClick={openCreateForm}>
            <Icon name="plus" size={17} />
            הוספת קרן השתלמות
          </button>
        </div>

        {funds.length === 0 ? (
          <div className="study-funds-empty">
            <strong>עדיין לא הוספתם קרנות השתלמות</strong>
            <p>הוסיפו קרן כדי לשמור את פרטיה ואת מועד הזכאות שלה.</p>
          </div>
        ) : (
          <div className="study-funds-table-scroll" ref={tableScrollRef}>
            <table className="study-funds-table" aria-label="קרנות השתלמות">
              <thead>
                <tr>
                  <th scope="col">שם בעל החשבון</th>
                  <th scope="col">שם הקרן</th>
                  <th scope="col">מספר הקרן</th>
                  <th scope="col">גוף מנהל</th>
                  <th scope="col">סכום</th>
                  <th scope="col">דמי ניהול מההפקדה (% בשנה)</th>
                  <th scope="col">מועד זכאות</th>
                  <th scope="col">עדכון אחרון</th>
                  <th scope="col"><span className="visually-hidden">פעולות</span></th>
                </tr>
              </thead>
              <tbody>
                {funds.map((fund) => {
                  const freshnessColor = getUpdateFreshnessColor(fund.updatedAt)
                  const freshnessLabel = getUpdateFreshnessLabel(freshnessColor)
                  const isActive = fund.id === activeFundId
                  return (
                    <tr key={fund.id}>
                      <th scope="row">{fund.accountHolder}</th>
                      <td>
                        <strong className={`study-fund-name freshness-${freshnessColor}`} title={freshnessLabel}>
                          {fund.name}
                        </strong>
                        <small className="study-fund-updated-date">{formatDateWithYear(fund.updatedAt)}</small>
                      </td>
                      <td className="study-fund-number">
                        <strong className={isActive ? 'study-fund-number-value is-active' : 'study-fund-number-value'}>
                          {fund.fundNumber}
                        </strong>
                        {isActive && <small className="study-fund-active-label">פעילה</small>}
                      </td>
                      <td>{fund.managingBody}</td>
                      <td className="study-fund-balance">{formatMoney(fund.balanceAgorot)}</td>
                      <td>{(fund.managementFeeBasisPoints / 100).toFixed(2)}%</td>
                      <td>{formatDateWithYear(fund.eligibilityDate)}</td>
                      <td>
                        <span className={`study-fund-freshness freshness-${freshnessColor}`}>
                          {freshnessLabel}
                        </span>
                        <button
                          className="text-button study-fund-mark-updated"
                          type="button"
                          onClick={() => onMarkUpdated(fund)}
                          aria-label={`סימון קרן ${fund.name} כעודכנה היום`}
                        >
                          סמן עודכן היום
                        </button>
                      </td>
                      <td>
                        <div className="study-fund-actions">
                          <button
                            className="icon-button"
                            type="button"
                            onClick={() => openEditForm(fund)}
                            aria-label={`עריכת קרן ${fund.name}`}
                          >
                            <Icon name="edit" size={16} />
                          </button>
                          <button
                            className="icon-button danger-quiet"
                            type="button"
                            onClick={() => openDeleteConfirmation(fund)}
                            aria-label={`מחיקת קרן ${fund.name}`}
                          >
                            <Icon name="trash" size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showForm && (
        <StudyFundModal
          key={editingFund?.id ?? 'new'}
          fund={editingFund}
          initiallyActive={editingFund ? editingFund.id === activeFundId : funds.length === 0}
          activeSelectionLocked={
            editingFund
              ? editingFund.id === activeFundId
              : funds.length === 0
          }
          onClose={() => setShowForm(false)}
          onSave={saveFund}
        />
      )}

      {deletingFund && (
        <div
          className="modal-backdrop"
          onKeyDown={(event) => event.key === 'Escape' && setDeletingFund(null)}
          onMouseDown={(event) => event.target === event.currentTarget && setDeletingFund(null)}
        >
          <section
            className="transaction-modal delete-transaction-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-study-fund-title"
            aria-describedby="delete-study-fund-description"
          >
            <div className="modal-heading">
              <div>
                <h2 id="delete-study-fund-title">מחיקת קרן השתלמות</h2>
                <p id="delete-study-fund-description">
                  למחוק את הקרן „{deletingFund.name}”? לא ניתן לשחזר אותה.
                </p>
              </div>
            </div>
            {requiresReplacement && (
              <label className="form-field study-fund-replacement-field">
                <span>הקרן שתסומן כפעילה <b>*</b></span>
                <select
                  required
                  value={replacementFundId}
                  onChange={(event) => setReplacementFundId(event.target.value)}
                >
                  <option value="">בחירת קרן</option>
                  {replacementCandidates.map((fund) => (
                    <option key={fund.id} value={fund.id}>
                      {fund.name} · {fund.fundNumber}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="modal-actions">
              <button
                className="button button-primary danger-button"
                type="button"
                disabled={requiresReplacement && !replacementFundId}
                onClick={() => {
                  onDelete(deletingFund, replacementFundId || null)
                  setDeletingFund(null)
                }}
              >
                מחיקת הקרן
              </button>
              <button className="button button-quiet" type="button" onClick={() => setDeletingFund(null)}>
                ביטול
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
