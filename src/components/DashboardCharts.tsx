import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatMoney } from '../data'

interface MonthTrend {
  label: string
  income: number
  expenses: number
  investments: number
}

interface CategoryTotal {
  category: string
  mainCategory: string
  amount: number
}

interface DashboardChartsProps {
  categoryTotals: CategoryTotal[]
  totalExpenses: number
  trends: MonthTrend[]
}

const chartColors = ['#6579d7', '#48a78b', '#e3a34e', '#9c79d0', '#e17d70', '#57a6c5', '#a8b764']
const tooltipStyle = {
  backgroundColor: 'var(--surface)',
  borderColor: 'var(--border)',
  borderRadius: 10,
  color: 'var(--ink)',
  fontFamily: 'Heebo, Arial, sans-serif',
  fontSize: 12,
  boxShadow: '0 8px 24px rgb(22 35 42 / 10%)',
}

export default function DashboardCharts({
  categoryTotals,
  totalExpenses,
  trends,
}: DashboardChartsProps) {
  const [selectedMainCategory, setSelectedMainCategory] = useState<string | null>(null)
  const mainCategoryTotals = useMemo(() => {
    const totals = new Map<string, number>()
    for (const total of categoryTotals) {
      totals.set(total.mainCategory, (totals.get(total.mainCategory) ?? 0) + total.amount)
    }
    return [...totals.entries()]
      .map(([category, amount]) => ({ category, mainCategory: category, amount }))
      .sort((first, second) => second.amount - first.amount)
  }, [categoryTotals])
  const chartData = selectedMainCategory
    ? categoryTotals.filter((total) => total.mainCategory === selectedMainCategory)
    : mainCategoryTotals
  const chartTotal = selectedMainCategory
    ? mainCategoryTotals.find((total) => total.mainCategory === selectedMainCategory)?.amount ?? 0
    : totalExpenses

  return (
    <section className="charts-grid" aria-label="גרפים וניתוח">
      <article className="panel chart-panel category-panel">
        <div className="panel-heading">
          <div>
            <h2>לאן הכסף הולך?</h2>
            <p>
              {selectedMainCategory
                ? `פירוט הוצאות: ${selectedMainCategory}`
                : 'פילוח הוצאות לפי קטגוריה ראשית · לחצו לפירוט'}
            </p>
          </div>
          {selectedMainCategory && (
            <button
              className="text-button chart-back-button"
              type="button"
              onClick={() => setSelectedMainCategory(null)}
            >
              לכל הקטגוריות
            </button>
          )}
          <span className="panel-icon"><FilterIcon /></span>
        </div>
        {chartData.length ? (
          <div className="donut-content">
            <div
              className="donut-chart"
              role="group"
              aria-label={`התפלגות ההוצאות החודשית ${selectedMainCategory ? `בקטגוריה ${selectedMainCategory}` : 'לפי קטגוריה ראשית'}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius="68%"
                    outerRadius="88%"
                    paddingAngle={3}
                    startAngle={90}
                    endAngle={-270}
                    stroke="none"
                    onClick={(_entry, index) => {
                      const clickedCategory = chartData[index]
                      if (!selectedMainCategory && clickedCategory) {
                        setSelectedMainCategory(clickedCategory.mainCategory)
                      }
                    }}
                  >
                    {chartData.map((total, index) => (
                      <Cell
                        key={total.category}
                        fill={chartColors[index % chartColors.length]}
                        cursor={selectedMainCategory ? 'default' : 'pointer'}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [formatMoney(Number(value)), 'הוצאה']}
                    contentStyle={tooltipStyle}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <span>{selectedMainCategory ? 'סה״כ בקטגוריה' : 'סה״כ הוצאות'}</span>
                <strong>{formatMoney(chartTotal, true)}</strong>
              </div>
            </div>
            <div className="category-legend">
              {chartData.slice(0, 5).map((total, index) => {
                const content = (
                  <>
                    <span className="legend-name">
                      <i style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                      {total.category}
                    </span>
                    <span className="legend-amount">{formatMoney(total.amount, true)}</span>
                  </>
                )
                return selectedMainCategory ? (
                  <div className="legend-row" key={total.category}>{content}</div>
                ) : (
                  <button
                    className="legend-row legend-button"
                    key={total.category}
                    type="button"
                    onClick={() => setSelectedMainCategory(total.mainCategory)}
                    aria-label={`פירוט הוצאות בקטגוריית ${total.category}`}
                  >
                    {content}
                  </button>
                )
              })}
              {chartData.length > 5 && (
                <p className="legend-more">ועוד {chartData.length - 5} קטגוריות</p>
              )}
            </div>
          </div>
        ) : (
          <EmptyChart message="אין עדיין הוצאות בחודש הזה" />
        )}
      </article>

      <article className="panel chart-panel trend-panel">
        <div className="panel-heading">
          <div>
            <h2>הכנסות מול הוצאות</h2>
            <p>מגמה לאורך ששת החודשים האחרונים</p>
          </div>
          <span className="panel-icon"><TrendIcon /></span>
        </div>
        {trends.some((month) => month.income || month.expenses || month.investments) ? (
          <>
            <div className="trend-chart" role="img" aria-label="השוואת הכנסות, הוצאות והשקעות לאורך ששת החודשים האחרונים">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trends} margin={{ top: 5, right: 0, left: 0, bottom: 0 }} barGap={5}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--muted)', fontSize: 10 }}
                  />
                  <YAxis
                    orientation="right"
                    width={43}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--muted)', fontSize: 9 }}
                    tickFormatter={(value: number) => formatMoney(value, true)}
                  />
                  <Tooltip
                    formatter={(value, name) => [formatMoney(Number(value)), name]}
                    contentStyle={tooltipStyle}
                    cursor={{ fill: 'var(--surface-muted)' }}
                  />
                  <Bar dataKey="income" name="הכנסות" fill="var(--success)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="הוצאות" fill="var(--bar-expense)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="investments" name="השקעות" fill="var(--purple)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-legend">
              <span><i className="legend-dot income-dot" /> הכנסות</span>
              <span><i className="legend-dot expense-dot" /> הוצאות</span>
              <span><i className="legend-dot investment-dot" /> השקעות</span>
            </div>
          </>
        ) : (
          <EmptyChart message="נוסיף כאן מגמה ברגע שיהיו תנועות" />
        )}
      </article>
    </section>
  )
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="chart-empty">
      <span className="empty-icon"><FilterIcon /></span>
      <p>{message}</p>
    </div>
  )
}

function FilterIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M4 7h16M7 12h10m-7 5h4" />
    </svg>
  )
}

function TrendIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3v18h18M7 14l4-4 4 4 6-7" />
    </svg>
  )
}
