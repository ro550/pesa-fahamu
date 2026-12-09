
import { useState } from 'react';
import { Link } from 'react-router-dom';
import BudgetWatch from '../components/dashboard/BudgetWatch.jsx';
import RecentExpenses from '../components/dashboard/RecentExpenses.jsx';
import CategoryPieChart from '../components/charts/CategoryPieChart.jsx';
import QuickAddExpense from '../components/dashboard/QuickAddExpense.jsx';
import MonthlyTrendChart from '../components/charts/MonthlyTrendChart.jsx';
import { EmptyState, ErrorMessage, Loading } from '../components/ui/Feedback.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { getBreakdown, getForecast, getTrend } from '../services/analytics.js';
import { currentMonthString, formatMonth } from '../utils/dates.js';
import { formatKes } from '../utils/formatCurrency.js';

function Stat({ label, value, hint }) {
  return (
    <div className="card">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export default function Dashboard() {
  const thisMonth = currentMonthString();
  const [month, setMonth] = useState(thisMonth);

  // Bumped after a quick add so every card on the page loads fresh numbers.
  const [refreshKey, setRefreshKey] = useState(0);

  const breakdown = useFetch(() => getBreakdown(month), [month, refreshKey]);
  const forecast = useFetch(() => getForecast(month), [month, refreshKey]);
  const trend = useFetch(() => getTrend(6), [refreshKey]);

  const total = breakdown.data?.totalKes;
  const topCategory = breakdown.data?.categories[0];
  const f = forecast.data;

  let forecastHint = '';
  if (f) {
    forecastHint = f.isFinal
      ? 'Final total for this month'
      : `About ${formatKes(f.spentSoFarKes / f.daysElapsed)} a day so far (day ${f.daysElapsed} of ${f.daysInMonth})`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-slate-500">{formatMonth(month)}</p>
        </div>

        <div>
          <label htmlFor="month" className="label">
            Month
          </label>
          <input
            id="month"
            type="month"
            max={thisMonth}
            value={month}
            onChange={(event) => event.target.value && setMonth(event.target.value)}
            className="input"
          />
        </div>
      </div>

      <QuickAddExpense onAdded={() => setRefreshKey((key) => key + 1)} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Spent" value={total === undefined ? '—' : formatKes(total)} />
        <Stat
          label={f?.isFinal ? 'Month total' : 'Projected month-end'}
          value={f ? formatKes(f.projectedTotalKes) : '—'}
          hint={forecastHint}
        />
        <Stat
          label="Top category"
          value={topCategory ? topCategory.name : '—'}
          hint={topCategory ? `${formatKes(topCategory.totalKes)} (${topCategory.percent}%)` : undefined}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card" aria-labelledby="by-category">
          <h2 id="by-category" className="mb-3 font-semibold">
            Spending by category
          </h2>

          {breakdown.loading && <Loading />}
          {breakdown.error && <ErrorMessage message={breakdown.error} onRetry={breakdown.reload} />}
          {breakdown.data &&
            (breakdown.data.categories.length === 0 ? (
              <EmptyState title={`No expenses in ${formatMonth(month)}`}>
                <Link to="/expenses" className="font-medium text-emerald-700 hover:underline">
                  Add your first expense
                </Link>
              </EmptyState>
            ) : (
              <CategoryPieChart categories={breakdown.data.categories} />
            ))}
        </section>

        <section className="card" aria-labelledby="trend">
          <h2 id="trend" className="mb-3 font-semibold">
            Last 6 months
          </h2>

          {trend.loading && <Loading />}
          {trend.error && <ErrorMessage message={trend.error} onRetry={trend.reload} />}
          {trend.data && <MonthlyTrendChart months={trend.data.months} selectedMonth={month} />}
        </section>
      </div>

      {/* Budget monitoring and recent expenses */}
      <div className="grid gap-4 lg:grid-cols-2">
        <BudgetWatch month={month} refreshKey={refreshKey} />
        <RecentExpenses month={month} refreshKey={refreshKey} />
      </div>
    </div>
  );
}
