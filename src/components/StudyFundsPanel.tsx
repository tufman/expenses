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
  onSave: (values: StudyFundInput, existingFund: StudyFund | null) => void
  onDelete: (fund: StudyFund) => void
  onMarkUpdated: (fund: StudyFund) => void
}

export default function StudyFundsPanel({
  funds,
  onSave,
  onDelete,
  onMarkUpdated,
}: StudyFundsPanelProps) {
  const [showForm, setShowForm] = useState(false)
  const [editingFund, setEditingFund] = useState<StudyFund | null>(null)
  const [deletingFund, setDeletingFund] = useState<StudyFund | null>(null)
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

  function saveFund(values: StudyFundInput) {
    onSave(values, editingFund)
    setShowForm(false)
  }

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
                  <th scope="col">שם הקרן</th>
                  <th scope="col">מספר הקרן</th>
                  <th scope="col">גוף מנהל</th>
                  <th scope="col">בעל החשבון</th>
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
                  return (
                    <tr key={fund.id}>
                      <th scope="row">
                        <strong className={`study-fund-name freshness-${freshnessColor}`} title={freshnessLabel}>
                          {fund.name}
                        </strong>
                        <small className="study-fund-updated-date">{formatDateWithYear(fund.updatedAt)}</small>
                      </th>
                      <td>{fund.fundNumber}</td>
                      <td>{fund.managingBody}</td>
                      <td>{fund.accountHolder}</td>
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
                            onClick={() => setDeletingFund(fund)}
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
            <div className="modal-actions">
              <button
                className="button button-primary danger-button"
                type="button"
                onClick={() => {
                  onDelete(deletingFund)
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
