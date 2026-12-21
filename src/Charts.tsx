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
import { formatMoney } from './data'

interface MonthTrend {
  label: string
  income: number
  expenses: number
}

interface DashboardChartsProps {
  categoryTotals: [string, number][]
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
  return (
    <section className="charts-grid" aria-label="גרפים וניתוח">
      <article className="panel chart-panel category-panel">
        <div className="panel-heading">
          <div>
            <h2>לאן הכסף הולך?</h2>
            <p>פילוח הוצאות לפי קטגוריה</p>
          </div>
          <span className="panel-icon"><FilterIcon /></span>
        </div>
        {categoryTotals.length ? (
          <div className="donut-content">
            <div className="donut-chart" role="img" aria-label="התפלגות ההוצאות החודשית לפי קטגוריות">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryTotals.map(([category, amount]) => ({ category, amount }))}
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
                  >
                    {categoryTotals.map(([category], index) => (
                      <Cell key={category} fill={chartColors[index % chartColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [formatMoney(Number(value)), 'הוצאה']}
                    contentStyle={tooltipStyle}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <span>סה״כ הוצאות</span>
                <strong>{formatMoney(totalExpenses, true)}</strong>
              </div>
            </div>
            <div className="category-legend">
              {categoryTotals.slice(0, 5).map(([category, amount], index) => (
                <div className="legend-row" key={category}>
                  <span className="legend-name">
                    <i style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                    {category}
                  </span>
                  <span className="legend-amount">{formatMoney(amount, true)}</span>
                </div>
              ))}
              {categoryTotals.length > 5 && (
                <p className="legend-more">ועוד {categoryTotals.length - 5} קטגוריות</p>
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
        {trends.some((month) => month.income || month.expenses) ? (
          <>
            <div className="trend-chart" role="img" aria-label="השוואת הכנסות והוצאות לאורך ששת החודשים האחרונים">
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
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-legend">
              <span><i className="legend-dot income-dot" /> הכנסות</span>
              <span><i className="legend-dot expense-dot" /> הוצאות</span>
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
