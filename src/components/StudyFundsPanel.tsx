import { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { StudyFund, StudyFundInput } from '../types'
import {
  formatDate,
  formatDateWithYear,
  formatMoney,
  getStudyFundBalanceSummary,
  getUpdateFreshnessColor,
  getUpdateFreshnessLabel,
  normalizeAccountHolder,
} from '../data'
import { Icon } from './Icons'
import StudyFundModal from './StudyFundModal'

interface StudyFundsPanelProps {
  funds: StudyFund[]
  onSave: (values: StudyFundInput, existingFund: StudyFund | null) => void
  onDelete: (fund: StudyFund) => void
}

interface StudyFundGroup {
  key: string
  accountHolder: string
  funds: StudyFund[]
  balanceAgorot: number
}

export default function StudyFundsPanel({
  funds,
  onSave,
  onDelete,
}: StudyFundsPanelProps) {
  const [showForm, setShowForm] = useState(false)
  const [editingFund, setEditingFund] = useState<StudyFund | null>(null)
  const [deletingFund, setDeletingFund] = useState<StudyFund | null>(null)
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set())
  const tableScrollRef = useRef<HTMLDivElement>(null)
  const fundGroups = useMemo(() => {
    const groups = new Map<string, StudyFundGroup>()
    for (const fund of funds) {
      const key = normalizeAccountHolder(fund.accountHolder)
      const group = groups.get(key) ?? {
        key,
        accountHolder: fund.accountHolder,
        funds: [],
        balanceAgorot: 0,
      }
      group.funds.push(fund)
      group.balanceAgorot += fund.balanceAgorot
      groups.set(key, group)
    }
    return [...groups.values()]
  }, [funds])
  const allGroupsExpanded =
    fundGroups.length > 0 && fundGroups.every((group) => expandedGroups.has(group.key))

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

  function openDeleteConfirmation(fund: StudyFund) {
    setDeletingFund(fund)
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

        {funds.length > 0 && <StudyFundsBalanceGraph funds={funds} />}

        {funds.length === 0 ? (
          <div className="study-funds-empty">
            <strong>עדיין לא הוספתם קרנות השתלמות</strong>
            <p>הוסיפו קרן כדי לשמור את פרטיה ואת מועד הזכאות שלה.</p>
          </div>
        ) : (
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
                      : new Set(fundGroups.map((group) => group.key)),
                  )
                }
              >
                <Icon name="chevron-down" size={14} />
                {allGroupsExpanded ? 'כיווץ כל הקרנות' : 'הרחבת כל הקרנות'}
              </button>
            </div>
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
                    <th scope="col">עודכן לאחרונה</th>
                    <th scope="col"><span className="visually-hidden">פעולות</span></th>
                  </tr>
                </thead>
                <tbody>
                  {fundGroups.map((group) => {
                    const isExpanded = expandedGroups.has(group.key)
                    return (
                      <Fragment key={group.key}>
                        <tr className="study-fund-group-row">
                          <th colSpan={9} scope="rowgroup">
                            <button
                              className="study-fund-group-toggle"
                              type="button"
                              aria-expanded={isExpanded}
                              onClick={() => toggleGroup(group.key)}
                            >
                              <Icon name="chevron-down" size={15} />
                              <span className="study-fund-group-name">{group.accountHolder}</span>
                              <small>{group.funds.length === 1 ? 'קרן אחת' : `${group.funds.length} קרנות`}</small>
                              <small className="study-fund-group-total">סה״כ {formatMoney(group.balanceAgorot)}</small>
                            </button>
                          </th>
                        </tr>
                        {isExpanded && group.funds.map((fund) => {
                          const freshnessColor = getUpdateFreshnessColor(fund.updatedAt)
                          const freshnessLabel = getUpdateFreshnessLabel(freshnessColor)
                          return (
                            <tr key={fund.id}>
                              <th scope="row">{fund.accountHolder}</th>
                              <td>
                                <strong className={`study-fund-name freshness-${freshnessColor}`} title={freshnessLabel}>
                                  {fund.name}
                                </strong>
                              </td>
                              <td className="study-fund-number">
                                <strong className={fund.isActive ? 'study-fund-number-value is-active' : 'study-fund-number-value'}>
                                  {fund.fundNumber}
                                </strong>
                                {fund.isActive && <small className="study-fund-active-label">פעילה</small>}
                              </td>
                              <td>{fund.managingBody}</td>
                              <td className="study-fund-balance">{formatMoney(fund.balanceAgorot)}</td>
                              <td>{(fund.managementFeeBasisPoints / 100).toFixed(2)}%</td>
                              <td>{formatDateWithYear(fund.eligibilityDate)}</td>
                              <td>
                                <div className="study-fund-updated-cell">
                                  <div className="updated-date-cell">
                                    <span className="transaction-date">{formatDate(fund.updatedAt)}</span>
                                  </div>
                                  <span className={`study-fund-freshness freshness-${freshnessColor}`}>
                                    {freshnessLabel}
                                  </span>
                                </div>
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
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {showForm && (
        <StudyFundModal
          key={editingFund?.id ?? 'new'}
          fund={editingFund}
          initiallyActive={editingFund?.isActive ?? funds.length === 0}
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

function StudyFundsBalanceGraph({ funds }: { funds: StudyFund[] }) {
  const { activeAgorot, inactiveAgorot, totalAgorot } = getStudyFundBalanceSummary(funds)
  const activeShare = totalAgorot === 0 ? 0 : (activeAgorot / totalAgorot) * 100
  const inactiveShare = totalAgorot === 0 ? 0 : 100 - activeShare

  return (
    <section className="study-funds-summary" aria-labelledby="study-funds-summary-title">
      <div className="study-funds-summary-total">
        <h2 id="study-funds-summary-title">סך יתרת הקרנות</h2>
        <strong>{formatMoney(totalAgorot)}</strong>
      </div>
      <div
        className="study-funds-balance-graph"
        role="img"
        aria-label={`התפלגות היתרה: פעילה ${formatMoney(activeAgorot)}, לא פעילה ${formatMoney(inactiveAgorot)}, סך הכול ${formatMoney(totalAgorot)}`}
      >
        <span
          className="study-funds-balance-active"
          style={{ width: `${activeShare}%` }}
        />
        <span
          className="study-funds-balance-inactive"
          style={{ width: `${inactiveShare}%` }}
        />
      </div>
      <dl className="study-funds-summary-legend">
        <div>
          <dt><i className="study-funds-legend-active" />יתרה פעילה</dt>
          <dd>{formatMoney(activeAgorot)}</dd>
        </div>
        <div>
          <dt><i className="study-funds-legend-inactive" />יתרה לא־פעילה</dt>
          <dd>{formatMoney(inactiveAgorot)}</dd>
        </div>
      </dl>
    </section>
  )
}
