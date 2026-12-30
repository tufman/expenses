import { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type {
  ChildSavingsAccount,
  PensionProductRecord,
  PensionProductSubmission,
  InvestmentProvidentFund,
  PensionFund,
  ProvidentFund,
  StudyFund,
} from '../types'
import {
  formatDate,
  formatDateWithYear,
  formatMoney,
  getInvestmentProvidentFundSummary,
  getStudyFundBalanceSummary,
  getUpdateFreshnessColor,
  getUpdateFreshnessLabel,
  normalizeAccountHolder,
} from '../data'
import { Icon } from './Icons'
import PensionProductModal from './PensionProductModal'

interface StudyFundsPanelProps {
  funds: StudyFund[]
  pensionFunds: PensionFund[]
  providentFunds: ProvidentFund[]
  investmentProvidentFunds: InvestmentProvidentFund[]
  childSavingsAccounts: ChildSavingsAccount[]
  onSave: (submission: PensionProductSubmission) => void
  onDelete: (product: PensionProductRecord) => void
}

interface AccountHolderGroup<T extends { accountHolder: string; balanceAgorot: number }> {
  key: string
  accountHolder: string
  funds: T[]
  balanceAgorot: number
}

function groupByAccountHolder<T extends { accountHolder: string; balanceAgorot: number }>(
  funds: T[],
): AccountHolderGroup<T>[] {
  const groups = new Map<string, AccountHolderGroup<T>>()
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
}

export default function StudyFundsPanel({
  funds,
  pensionFunds,
  providentFunds,
  investmentProvidentFunds,
  childSavingsAccounts,
  onSave,
  onDelete,
}: StudyFundsPanelProps) {
  const [showForm, setShowForm] = useState(false)
  const [showProductDetails, setShowProductDetails] = useState(false)
  const [editingProduct, setEditingProduct] = useState<PensionProductRecord | null>(null)
  const [deletingProduct, setDeletingProduct] = useState<PensionProductRecord | null>(null)
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set())
  const [expandedPensionGroups, setExpandedPensionGroups] = useState<Set<string>>(() => new Set())
  const [expandedProvidentGroups, setExpandedProvidentGroups] = useState<Set<string>>(() => new Set())
  const [expandedInvestmentProvidentGroups, setExpandedInvestmentProvidentGroups] =
    useState<Set<string>>(() => new Set())
  const [expandedChildSavingsGroups, setExpandedChildSavingsGroups] =
    useState<Set<string>>(() => new Set())
  const studyFundsTableRef = useRef<HTMLDivElement>(null)
  const pensionFundsTableRef = useRef<HTMLDivElement>(null)
  const providentFundsTableRef = useRef<HTMLDivElement>(null)
  const investmentProvidentFundsTableRef = useRef<HTMLDivElement>(null)
  const childSavingsTableRef = useRef<HTMLDivElement>(null)
  const fundGroups = useMemo(() => groupByAccountHolder(funds), [funds])
  const pensionFundGroups = useMemo(
    () => groupByAccountHolder(pensionFunds),
    [pensionFunds],
  )
  const providentFundGroups = useMemo(
    () => groupByAccountHolder(providentFunds),
    [providentFunds],
  )
  const investmentProvidentFundGroups = useMemo(
    () => groupByAccountHolder(investmentProvidentFunds),
    [investmentProvidentFunds],
  )
  const childSavingsGroups = useMemo(
    () => groupByAccountHolder(childSavingsAccounts),
    [childSavingsAccounts],
  )
  const investmentProvidentFundSummary = useMemo(
    () => getInvestmentProvidentFundSummary(investmentProvidentFunds),
    [investmentProvidentFunds],
  )
  const allGroupsExpanded =
    fundGroups.length > 0 && fundGroups.every((group) => expandedGroups.has(group.key))
  const allPensionGroupsExpanded =
    pensionFundGroups.length > 0 &&
    pensionFundGroups.every((group) => expandedPensionGroups.has(group.key))
  const allProvidentGroupsExpanded =
    providentFundGroups.length > 0 &&
    providentFundGroups.every((group) => expandedProvidentGroups.has(group.key))
  const allInvestmentProvidentGroupsExpanded =
    investmentProvidentFundGroups.length > 0 &&
    investmentProvidentFundGroups.every((group) => expandedInvestmentProvidentGroups.has(group.key))
  const allChildSavingsGroupsExpanded =
    childSavingsGroups.length > 0 &&
    childSavingsGroups.every((group) => expandedChildSavingsGroups.has(group.key))
  const hasProductData =
    funds.length + pensionFunds.length + providentFunds.length + investmentProvidentFunds.length + childSavingsAccounts.length > 0

  useLayoutEffect(() => {
    const alignToFirstColumn = () => {
      for (const table of [
        studyFundsTableRef.current,
        pensionFundsTableRef.current,
        providentFundsTableRef.current,
        investmentProvidentFundsTableRef.current,
        childSavingsTableRef.current,
      ]) {
        if (table) table.scrollLeft = table.scrollWidth
      }
    }
    alignToFirstColumn()
    window.addEventListener('resize', alignToFirstColumn)
    return () => window.removeEventListener('resize', alignToFirstColumn)
  }, [
    funds.length,
    pensionFunds.length,
    providentFunds.length,
    investmentProvidentFunds.length,
    childSavingsAccounts.length,
    showProductDetails,
  ])

  function openCreateForm() {
    setEditingProduct(null)
    setShowForm(true)
  }

  function openEditForm(product: PensionProductRecord) {
    setEditingProduct(product)
    setShowForm(true)
  }

  function saveProduct(submission: PensionProductSubmission) {
    onSave(submission)
    setShowForm(false)
  }

  function toggleGroup(groupKey: string) {
    setExpandedGroups((current) => {
      const next = new Set(current)
      if (next.has(groupKey)) next.delete(groupKey)
      else next.add(groupKey)
      return next
    })
  }

  function togglePensionGroup(groupKey: string) {
    setExpandedPensionGroups((current) => {
      const next = new Set(current)
      if (next.has(groupKey)) next.delete(groupKey)
      else next.add(groupKey)
      return next
    })
  }

  function toggleProvidentGroup(groupKey: string) {
    setExpandedProvidentGroups((current) => {
      const next = new Set(current)
      if (next.has(groupKey)) next.delete(groupKey)
      else next.add(groupKey)
      return next
    })
  }

  function toggleInvestmentProvidentGroup(groupKey: string) {
    setExpandedInvestmentProvidentGroups((current) => {
      const next = new Set(current)
      if (next.has(groupKey)) next.delete(groupKey)
      else next.add(groupKey)
      return next
    })
  }

  function toggleChildSavingsGroup(groupKey: string) {
    setExpandedChildSavingsGroups((current) => {
      const next = new Set(current)
      if (next.has(groupKey)) next.delete(groupKey)
      else next.add(groupKey)
      return next
    })
  }

  const deletingProductName = deletingProduct?.kind === 'studyFund'
    ? 'קרן השתלמות'
    : deletingProduct?.kind === 'investmentProvidentFund'
      ? 'קופת גמל להשקעה'
      : deletingProduct?.kind === 'pensionFund'
        ? 'קרן פנסיה'
      : deletingProduct?.kind === 'childSavings'
        ? 'חיסכון לכל ילד'
      : 'קופת גמל'
  const deletingProductItem = deletingProduct?.kind === 'childSavings'
    ? `${deletingProduct.fund.accountHolder} (${deletingProduct.fund.fundNumber})`
    : deletingProduct?.fund.name ?? ''

  return (
    <>
      <section className="panel study-funds-panel" aria-labelledby="pension-products-title">
        <div className="study-funds-heading">
          <div>
            <p className="eyebrow">המוצרים הפנסיוניים שלכם</p>
            <h1 id="pension-products-title">מוצרים פנסיוניים</h1>
            <p>
              תמונת מצב עדכנית של קרנות הפנסיה, קרנות ההשתלמות, קופות הגמל, קופות הגמל להשקעה וחיסכון לכל ילד.
            </p>
          </div>
          <div className="study-funds-heading-actions">
            {hasProductData && (
              <button
                className="button button-quiet"
                type="button"
                aria-expanded={showProductDetails}
                onClick={() => setShowProductDetails((current) => !current)}
              >
                {showProductDetails ? 'הסתרת פרטים' : 'הצגת פרטים'}
              </button>
            )}
            <button className="button button-primary" type="button" onClick={openCreateForm}>
              <Icon name="plus" size={17} />
              הוספת מוצר פנסיוני
            </button>
          </div>
        </div>

        <section className="pension-product-section pension-funds-section" aria-labelledby="pension-funds-title">
          <div className="pension-product-section-heading">
            <h2 id="pension-funds-title">קרנות פנסיה</h2>
          </div>
          {pensionFunds.length > 0 && (
            <section className="study-funds-summary" aria-labelledby="pension-funds-summary-title">
              <div className="study-funds-summary-total">
                <h3 id="pension-funds-summary-title">סך יתרת קרנות הפנסיה</h3>
                <strong>
                  {formatMoney(
                    pensionFunds.reduce((total, fund) => total + fund.balanceAgorot, 0),
                  )}
                </strong>
              </div>
            </section>
          )}
          {pensionFunds.length === 0 ? (
            <div className="study-funds-empty">
              <strong>עדיין לא הוספתם קרנות פנסיה</strong>
              <p>אפשר להוסיף קרן פנסיה מהכפתור למעלה.</p>
            </div>
          ) : showProductDetails ? (
            <>
              <div className="group-bulk-toggle-row">
                <button
                  className="text-button group-bulk-toggle"
                  type="button"
                  aria-pressed={allPensionGroupsExpanded}
                  onClick={() =>
                    setExpandedPensionGroups(
                      allPensionGroupsExpanded
                        ? new Set()
                        : new Set(pensionFundGroups.map((group) => group.key)),
                    )
                  }
                >
                  <Icon name="chevron-down" size={14} />
                  {allPensionGroupsExpanded ? 'כיווץ כל קרנות הפנסיה' : 'הרחבת כל קרנות הפנסיה'}
                </button>
              </div>
              <div className="study-funds-table-scroll" ref={pensionFundsTableRef}>
                <table className="study-funds-table pension-funds-table" aria-label="קרנות פנסיה">
                  <thead>
                    <tr>
                      <th scope="col">שם בעל החשבון</th>
                      <th scope="col">שם הקרן</th>
                      <th scope="col">מספר הקרן</th>
                      <th scope="col">גוף מנהל</th>
                      <th scope="col">סכום</th>
                      <th scope="col">דמי ניהול מהפקדה</th>
                      <th scope="col">דמי ניהול מחיסכון</th>
                      <th scope="col">סכום משכורת קובעת</th>
                      <th scope="col">תגמולי עובד</th>
                      <th scope="col">% הפקדות עובד</th>
                      <th scope="col">תגמולי מעסיק</th>
                      <th scope="col">פיצויים</th>
                      <th scope="col">% הפקדות מעסיק</th>
                      <th scope="col">עודכן לאחרונה</th>
                      <th scope="col"><span className="visually-hidden">פעולות</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {pensionFundGroups.map((group) => {
                      const isExpanded = expandedPensionGroups.has(group.key)
                      return (
                        <Fragment key={group.key}>
                          <tr className="study-fund-group-row">
                            <th colSpan={15} scope="rowgroup">
                              <button
                                className="study-fund-group-toggle"
                                type="button"
                                aria-expanded={isExpanded}
                                onClick={() => togglePensionGroup(group.key)}
                              >
                                <Icon name="chevron-down" size={15} />
                                <span className="study-fund-group-name">{group.accountHolder}</span>
                                <small>
                                  {group.funds.length === 1
                                    ? 'קרן פנסיה אחת'
                                    : `${group.funds.length} קרנות פנסיה`}
                                </small>
                                <small className="study-fund-group-total">
                                  סה״כ {formatMoney(group.balanceAgorot)}
                                </small>
                              </button>
                            </th>
                          </tr>
                          {isExpanded && group.funds.map((fund) => (
                            <PensionFundRow
                              key={fund.id}
                              fund={fund}
                              onEdit={() => openEditForm({ kind: 'pensionFund', fund })}
                              onDelete={() => setDeletingProduct({ kind: 'pensionFund', fund })}
                            />
                          ))}
                        </Fragment>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </section>

        <section className="pension-product-section" aria-labelledby="study-funds-title">
          <div className="pension-product-section-heading">
            <h2 id="study-funds-title">קרנות השתלמות</h2>
          </div>
          {funds.length > 0 && (
            <StudyFundsBalanceGraph funds={funds} showBreakdown={showProductDetails} />
          )}

          {funds.length === 0 ? (
            <div className="study-funds-empty">
              <strong>עדיין לא הוספתם קרנות השתלמות</strong>
              <p>אפשר להוסיף קרן השתלמות או קופת גמל מהכפתור למעלה.</p>
            </div>
          ) : showProductDetails ? (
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
              <div className="study-funds-table-scroll" ref={studyFundsTableRef}>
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
                          {isExpanded && group.funds.map((fund) => (
                            <StudyFundRow
                              key={fund.id}
                              fund={fund}
                              onEdit={() => openEditForm({ kind: 'studyFund', fund })}
                              onDelete={() => setDeletingProduct({ kind: 'studyFund', fund })}
                            />
                          ))}
                        </Fragment>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </section>

        <section className="pension-product-section provident-funds-section" aria-labelledby="provident-funds-title">
          <div className="pension-product-section-heading">
            <h2 id="provident-funds-title">קופות גמל</h2>
          </div>
          {providentFunds.length > 0 && (
            <section
              className="study-funds-summary"
              aria-labelledby="provident-funds-summary-title"
            >
              <div className="study-funds-summary-total">
                <h3 id="provident-funds-summary-title">סך יתרת קופות הגמל</h3>
                <strong>
                  {formatMoney(
                    providentFunds.reduce((total, fund) => total + fund.balanceAgorot, 0),
                  )}
                </strong>
              </div>
            </section>
          )}
          {providentFunds.length === 0 ? (
            <div className="study-funds-empty">
              <strong>עדיין לא הוספתם קופות גמל</strong>
              <p>הוסיפו קופה כדי לשמור את פרטיה ואת היתרה העדכנית.</p>
            </div>
          ) : showProductDetails ? (
            <>
              <div className="group-bulk-toggle-row">
                <button
                  className="text-button group-bulk-toggle"
                  type="button"
                  aria-pressed={allProvidentGroupsExpanded}
                  onClick={() =>
                    setExpandedProvidentGroups(
                      allProvidentGroupsExpanded
                        ? new Set()
                        : new Set(providentFundGroups.map((group) => group.key)),
                    )
                  }
                >
                  <Icon name="chevron-down" size={14} />
                  {allProvidentGroupsExpanded ? 'כיווץ כל קופות הגמל' : 'הרחבת כל קופות הגמל'}
                </button>
              </div>
              <div className="study-funds-table-scroll" ref={providentFundsTableRef}>
                <table className="study-funds-table provident-funds-table" aria-label="קופות גמל">
                  <thead>
                    <tr>
                      <th scope="col">שם בעל החשבון</th>
                      <th scope="col">שם הקופה</th>
                      <th scope="col">מספר הקופה</th>
                      <th scope="col">גוף מנהל</th>
                      <th scope="col">סכום</th>
                      <th scope="col">דמי ניהול</th>
                      <th scope="col">מועד זכאות</th>
                      <th scope="col">עודכן לאחרונה</th>
                      <th scope="col">טקסט חופשי</th>
                      <th scope="col"><span className="visually-hidden">פעולות</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {providentFundGroups.map((group) => {
                      const isExpanded = expandedProvidentGroups.has(group.key)
                      return (
                        <Fragment key={group.key}>
                          <tr className="study-fund-group-row">
                            <th colSpan={10} scope="rowgroup">
                              <button
                                className="study-fund-group-toggle"
                                type="button"
                                aria-expanded={isExpanded}
                                onClick={() => toggleProvidentGroup(group.key)}
                              >
                                <Icon name="chevron-down" size={15} />
                                <span className="study-fund-group-name">{group.accountHolder}</span>
                                <small>
                                  {group.funds.length === 1
                                    ? 'קופה אחת'
                                    : `${group.funds.length} קופות`}
                                </small>
                                <small className="study-fund-group-total">
                                  סה״כ {formatMoney(group.balanceAgorot)}
                                </small>
                              </button>
                            </th>
                          </tr>
                          {isExpanded && group.funds.map((fund) => (
                            <ProvidentFundRow
                              key={fund.id}
                              fund={fund}
                              onEdit={() => openEditForm({ kind: 'providentFund', fund })}
                              onDelete={() => setDeletingProduct({ kind: 'providentFund', fund })}
                            />
                          ))}
                        </Fragment>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </section>

        <section
          className="pension-product-section investment-provident-funds-section"
          aria-labelledby="investment-provident-funds-title"
        >
          <div className="pension-product-section-heading">
            <h2 id="investment-provident-funds-title">קופות גמל להשקעה</h2>
          </div>
          {investmentProvidentFunds.length > 0 && (
            <section
              className="study-funds-summary"
              aria-label="סיכום קופות גמל להשקעה"
            >
              <div className="study-funds-summary-total">
                <h3>סך יתרת קופות הגמל להשקעה</h3>
                <strong>{formatMoney(investmentProvidentFundSummary.balanceAgorot)}</strong>
              </div>
              <div className="study-funds-summary-total">
                <h3>סכום להשקעה</h3>
                <strong>
                  {formatMoney(investmentProvidentFundSummary.monthlyDepositAgorot)}
                </strong>
              </div>
            </section>
          )}
          {investmentProvidentFunds.length === 0 ? (
            <div className="study-funds-empty">
              <strong>עדיין לא הוספתם קופות גמל להשקעה</strong>
              <p>אפשר להוסיף קופה מהכפתור למעלה.</p>
            </div>
          ) : showProductDetails ? (
            <>
              <div className="group-bulk-toggle-row">
                <button
                  className="text-button group-bulk-toggle"
                  type="button"
                  aria-pressed={allInvestmentProvidentGroupsExpanded}
                  onClick={() =>
                    setExpandedInvestmentProvidentGroups(
                      allInvestmentProvidentGroupsExpanded
                        ? new Set()
                        : new Set(investmentProvidentFundGroups.map((group) => group.key)),
                    )
                  }
                >
                  <Icon name="chevron-down" size={14} />
                  {allInvestmentProvidentGroupsExpanded
                    ? 'כיווץ כל קופות הגמל להשקעה'
                    : 'הרחבת כל קופות הגמל להשקעה'}
                </button>
              </div>
              <div className="study-funds-table-scroll" ref={investmentProvidentFundsTableRef}>
                <table
                  className="study-funds-table investment-provident-funds-table"
                  aria-label="קופות גמל להשקעה"
                >
                  <thead>
                    <tr>
                      <th scope="col">שם בעל החשבון</th>
                      <th scope="col">שם הקופה</th>
                      <th scope="col">מספר הקופה</th>
                      <th scope="col">גוף מנהל</th>
                      <th scope="col">סכום</th>
                      <th scope="col">הפקדה חודשית</th>
                      <th scope="col">דמי ניהול</th>
                      <th scope="col">עודכן לאחרונה</th>
                      <th scope="col"><span className="visually-hidden">פעולות</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {investmentProvidentFundGroups.map((group) => {
                      const isExpanded = expandedInvestmentProvidentGroups.has(group.key)
                      return (
                        <Fragment key={group.key}>
                          <tr className="study-fund-group-row">
                            <th colSpan={9} scope="rowgroup">
                              <button
                                className="study-fund-group-toggle"
                                type="button"
                                aria-expanded={isExpanded}
                                onClick={() => toggleInvestmentProvidentGroup(group.key)}
                              >
                                <Icon name="chevron-down" size={15} />
                                <span className="study-fund-group-name">{group.accountHolder}</span>
                                <small>
                                  {group.funds.length === 1
                                    ? 'קופה אחת'
                                    : `${group.funds.length} קופות`}
                                </small>
                                <small className="study-fund-group-total">
                                  סה״כ {formatMoney(group.balanceAgorot)}
                                </small>
                              </button>
                            </th>
                          </tr>
                          {isExpanded && group.funds.map((fund) => (
                            <InvestmentProvidentFundRow
                              key={fund.id}
                              fund={fund}
                              onEdit={() => openEditForm({ kind: 'investmentProvidentFund', fund })}
                              onDelete={() => setDeletingProduct({ kind: 'investmentProvidentFund', fund })}
                            />
                          ))}
                        </Fragment>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </section>

        <section
          className="pension-product-section child-savings-section"
          aria-labelledby="child-savings-title"
        >
          <div className="pension-product-section-heading">
            <h2 id="child-savings-title">חיסכון לכל ילד</h2>
          </div>
          {childSavingsAccounts.length > 0 && (
            <section
              className="study-funds-summary"
              aria-labelledby="child-savings-summary-title"
            >
              <div className="study-funds-summary-total">
                <h3 id="child-savings-summary-title">סך יתרת חיסכון לכל ילד</h3>
                <strong>
                  {formatMoney(
                    childSavingsAccounts.reduce(
                      (total, account) => total + account.balanceAgorot,
                      0,
                    ),
                  )}
                </strong>
              </div>
            </section>
          )}
          {childSavingsAccounts.length === 0 ? (
            <div className="study-funds-empty">
              <strong>עדיין לא הוספתם חשבונות חיסכון לכל ילד</strong>
              <p>אפשר להוסיף חשבון מהכפתור למעלה.</p>
            </div>
          ) : showProductDetails ? (
            <>
              <div className="group-bulk-toggle-row">
                <button
                  className="text-button group-bulk-toggle"
                  type="button"
                  aria-pressed={allChildSavingsGroupsExpanded}
                  onClick={() =>
                    setExpandedChildSavingsGroups(
                      allChildSavingsGroupsExpanded
                        ? new Set()
                        : new Set(childSavingsGroups.map((group) => group.key)),
                    )
                  }
                >
                  <Icon name="chevron-down" size={14} />
                  {allChildSavingsGroupsExpanded
                    ? 'כיווץ כל חשבונות החיסכון'
                    : 'הרחבת כל חשבונות החיסכון'}
                </button>
              </div>
              <div className="study-funds-table-scroll" ref={childSavingsTableRef}>
                <table className="study-funds-table child-savings-table" aria-label="חיסכון לכל ילד">
                  <thead>
                    <tr>
                      <th scope="col">שם בעל החשבון</th>
                      <th scope="col">מספר קופה/עמית</th>
                      <th scope="col">גוף מנהל</th>
                      <th scope="col">סכום</th>
                      <th scope="col">טקסט חופשי</th>
                      <th scope="col"><span className="visually-hidden">פעולות</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {childSavingsGroups.map((group) => {
                      const isExpanded = expandedChildSavingsGroups.has(group.key)
                      return (
                        <Fragment key={group.key}>
                          <tr className="study-fund-group-row">
                            <th colSpan={6} scope="rowgroup">
                              <button
                                className="study-fund-group-toggle"
                                type="button"
                                aria-expanded={isExpanded}
                                onClick={() => toggleChildSavingsGroup(group.key)}
                              >
                                <Icon name="chevron-down" size={15} />
                                <span className="study-fund-group-name">{group.accountHolder}</span>
                                <small>
                                  {group.funds.length === 1
                                    ? 'חשבון אחד'
                                    : `${group.funds.length} חשבונות`}
                                </small>
                                <small className="study-fund-group-total">
                                  סה״כ {formatMoney(group.balanceAgorot)}
                                </small>
                              </button>
                            </th>
                          </tr>
                          {isExpanded && group.funds.map((account) => (
                            <ChildSavingsRow
                              key={account.id}
                              account={account}
                              onEdit={() => openEditForm({ kind: 'childSavings', fund: account })}
                              onDelete={() => setDeletingProduct({ kind: 'childSavings', fund: account })}
                            />
                          ))}
                        </Fragment>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </section>
      </section>

      {showForm && (
        <PensionProductModal
          key={editingProduct?.fund.id ?? 'new'}
          product={editingProduct}
          initialKind="studyFund"
          initiallyActive={funds.length === 0}
          onClose={() => setShowForm(false)}
          onSave={saveProduct}
        />
      )}

      {deletingProduct && (
        <div
          className="modal-backdrop"
          onKeyDown={(event) => event.key === 'Escape' && setDeletingProduct(null)}
          onMouseDown={(event) => event.target === event.currentTarget && setDeletingProduct(null)}
        >
          <section
            className="transaction-modal delete-transaction-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-pension-product-title"
            aria-describedby="delete-pension-product-description"
          >
            <div className="modal-heading">
              <div>
                <h2 id="delete-pension-product-title">מחיקת {deletingProductName}</h2>
                <p id="delete-pension-product-description">
                  למחוק את המוצר „{deletingProductItem}”? לא ניתן לשחזר אותו.
                </p>
              </div>
            </div>
            <div className="modal-actions">
              <button
                className="button button-primary danger-button"
                type="button"
                onClick={() => {
                  onDelete(deletingProduct)
                  setDeletingProduct(null)
                }}
              >
                מחיקת {deletingProductName}
              </button>
              <button className="button button-quiet" type="button" onClick={() => setDeletingProduct(null)}>
                ביטול
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}

function StudyFundRow({
  fund,
  onEdit,
  onDelete,
}: {
  fund: StudyFund
  onEdit: () => void
  onDelete: () => void
}) {
  const freshnessColor = getUpdateFreshnessColor(fund.updatedAt)
  const freshnessLabel = getUpdateFreshnessLabel(freshnessColor)

  return (
    <tr>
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
      <td><UpdatedDateCell updatedAt={fund.updatedAt} freshnessColor={freshnessColor} freshnessLabel={freshnessLabel} /></td>
      <td><ProductActions productType="קרן" productName={fund.name} onEdit={onEdit} onDelete={onDelete} /></td>
    </tr>
  )
}

function PensionFundRow({
  fund,
  onEdit,
  onDelete,
}: {
  fund: PensionFund
  onEdit: () => void
  onDelete: () => void
}) {
  const freshnessColor = getUpdateFreshnessColor(fund.updatedAt)
  const freshnessLabel = getUpdateFreshnessLabel(freshnessColor)

  return (
    <tr>
      <th scope="row">{fund.accountHolder}</th>
      <td>
        <strong className={`study-fund-name freshness-${freshnessColor}`} title={freshnessLabel}>
          {fund.name}
        </strong>
      </td>
      <td>{fund.fundNumber}</td>
      <td>{fund.managingBody}</td>
      <td className="study-fund-balance">{formatMoney(fund.balanceAgorot)}</td>
      <td>{(fund.managementFeeDepositBasisPoints / 100).toFixed(2)}%</td>
      <td>{(fund.managementFeeSavingsBasisPoints / 100).toFixed(2)}%</td>
      <td>{formatMoney(fund.determiningSalaryAgorot)}</td>
      <td>{formatMoney(fund.employeeBenefitsAgorot)}</td>
      <td>{formatContributionRate(fund.employeeBenefitsAgorot, fund.determiningSalaryAgorot)}</td>
      <td>{formatMoney(fund.employerBenefitsAgorot)}</td>
      <td>{formatMoney(fund.severancePayAgorot)}</td>
      <td>
        {formatContributionRate(
          fund.employerBenefitsAgorot + fund.severancePayAgorot,
          fund.determiningSalaryAgorot,
        )}
      </td>
      <td>
        <UpdatedDateCell
          updatedAt={fund.updatedAt}
          freshnessColor={freshnessColor}
          freshnessLabel={freshnessLabel}
        />
      </td>
      <td>
        <ProductActions
          productType="קרן פנסיה"
          productName={fund.name}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </td>
    </tr>
  )
}

function formatContributionRate(contributionAgorot: number, salaryAgorot: number): string {
  if (salaryAgorot <= 0) return '—'
  return `${((contributionAgorot / salaryAgorot) * 100).toFixed(2)}%`
}

function ProvidentFundRow({
  fund,
  onEdit,
  onDelete,
}: {
  fund: ProvidentFund
  onEdit: () => void
  onDelete: () => void
}) {
  const freshnessColor = getUpdateFreshnessColor(fund.updatedAt)
  const freshnessLabel = getUpdateFreshnessLabel(freshnessColor)
  const managementFee = fund.managementFeeBasisPoints === null
    ? '—'
    : `${(fund.managementFeeBasisPoints / 100).toFixed(2)}%`

  return (
    <tr>
      <th scope="row">{fund.accountHolder}</th>
      <td>
        <strong className={`study-fund-name freshness-${freshnessColor}`} title={freshnessLabel}>
          {fund.name}
        </strong>
      </td>
      <td>{fund.fundNumber}</td>
      <td>{fund.managingBody}</td>
      <td className="study-fund-balance">{formatMoney(fund.balanceAgorot)}</td>
      <td>{managementFee}</td>
      <td>{fund.eligibilityDate ? formatDateWithYear(fund.eligibilityDate) : '—'}</td>
      <td><UpdatedDateCell updatedAt={fund.updatedAt} freshnessColor={freshnessColor} freshnessLabel={freshnessLabel} /></td>
      <td className="provident-fund-notes">{fund.notes || '—'}</td>
      <td><ProductActions productType="קופת גמל" productName={fund.name} onEdit={onEdit} onDelete={onDelete} /></td>
    </tr>
  )
}

function InvestmentProvidentFundRow({
  fund,
  onEdit,
  onDelete,
}: {
  fund: InvestmentProvidentFund
  onEdit: () => void
  onDelete: () => void
}) {
  const freshnessColor = getUpdateFreshnessColor(fund.updatedAt)
  const freshnessLabel = getUpdateFreshnessLabel(freshnessColor)
  const monthlyDeposit = fund.monthlyDepositAgorot === null
    ? 'אין הפקדה חודשית קבועה'
    : formatMoney(fund.monthlyDepositAgorot)
  const managementFee = fund.managementFeeBasisPoints === null
    ? '—'
    : `${(fund.managementFeeBasisPoints / 100).toFixed(2)}%`

  return (
    <tr>
      <th scope="row">{fund.accountHolder}</th>
      <td>
        <strong className={`study-fund-name freshness-${freshnessColor}`} title={freshnessLabel}>
          {fund.name}
        </strong>
      </td>
      <td>{fund.fundNumber}</td>
      <td>{fund.managingBody}</td>
      <td className="study-fund-balance">{formatMoney(fund.balanceAgorot)}</td>
      <td>{monthlyDeposit}</td>
      <td>{managementFee}</td>
      <td>
        <UpdatedDateCell
          updatedAt={fund.updatedAt}
          freshnessColor={freshnessColor}
          freshnessLabel={freshnessLabel}
        />
      </td>
      <td>
        <ProductActions
          productType="קופת גמל להשקעה"
          productName={fund.name}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </td>
    </tr>
  )
}

function ChildSavingsRow({
  account,
  onEdit,
  onDelete,
}: {
  account: ChildSavingsAccount
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <tr>
      <th scope="row">{account.accountHolder}</th>
      <td>{account.fundNumber}</td>
      <td>{account.managingBody || '—'}</td>
      <td className="study-fund-balance">{formatMoney(account.balanceAgorot)}</td>
      <td className="child-savings-notes">{account.notes || '—'}</td>
      <td>
        <ProductActions
          productType="חיסכון לכל ילד"
          productName={account.fundNumber}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </td>
    </tr>
  )
}

function UpdatedDateCell({
  updatedAt,
  freshnessColor,
  freshnessLabel,
}: {
  updatedAt: string
  freshnessColor: ReturnType<typeof getUpdateFreshnessColor>
  freshnessLabel: string
}) {
  return (
    <div className="study-fund-updated-cell">
      <div className="updated-date-cell">
        <span className="transaction-date">{formatDate(updatedAt)}</span>
      </div>
      <span className={`study-fund-freshness freshness-${freshnessColor}`}>
        {freshnessLabel}
      </span>
    </div>
  )
}

function ProductActions({
  productType,
  productName,
  onEdit,
  onDelete,
}: {
  productType: string
  productName: string
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="study-fund-actions">
      <button className="icon-button" type="button" onClick={onEdit} aria-label={`עריכת ${productType} ${productName}`}>
        <Icon name="edit" size={16} />
      </button>
      <button
        className="icon-button danger-quiet"
        type="button"
        onClick={onDelete}
        aria-label={`מחיקת ${productType} ${productName}`}
      >
        <Icon name="trash" size={16} />
      </button>
    </div>
  )
}

function StudyFundsBalanceGraph({
  funds,
  showBreakdown,
}: {
  funds: StudyFund[]
  showBreakdown: boolean
}) {
  const { activeAgorot, inactiveAgorot, totalAgorot } = getStudyFundBalanceSummary(funds)
  const activeShare = totalAgorot === 0 ? 0 : (activeAgorot / totalAgorot) * 100
  const inactiveShare = totalAgorot === 0 ? 0 : 100 - activeShare

  return (
    <section className="study-funds-summary" aria-labelledby="study-funds-summary-title">
      <div className="study-funds-summary-total">
        <h3 id="study-funds-summary-title">סך יתרת הקרנות</h3>
        <strong>{formatMoney(totalAgorot)}</strong>
      </div>
      {showBreakdown && (
        <>
          <div
            className="study-funds-balance-graph"
            role="img"
            aria-label={`התפלגות היתרה: פעילה ${formatMoney(activeAgorot)}, לא פעילה ${formatMoney(inactiveAgorot)}, סך הכול ${formatMoney(totalAgorot)}`}
          >
            <span className="study-funds-balance-active" style={{ width: `${activeShare}%` }} />
            <span className="study-funds-balance-inactive" style={{ width: `${inactiveShare}%` }} />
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
        </>
      )}
    </section>
  )
}
