import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lightbulb, RefreshCw, Sparkles, TrendingUp } from 'lucide-react';
import { EmptyState, ErrorMessage, Loading } from '../components/ui/Feedback.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { getAiAdvice } from '../services/ai.js';
import { currentMonthString, formatMonth } from '../utils/dates.js';
import { formatKes } from '../utils/formatCurrency.js';

function MetricCard({ label, value, hint }) {
  return (
    <div className="card">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export default function Insights() {
  const thisMonth = currentMonthString();
  const [month, setMonth] = useState(thisMonth);
  const advice = useFetch(() => getAiAdvice(month), [month]);

  const data = advice.data;
  const metrics = data?.metrics;
  const updatedAt = data?.generatedAt
    ? new Date(data.generatedAt).toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  let monthComparison = 'No prior month data';
  if (metrics && metrics.changePercent !== null) {
    monthComparison =
      metrics.changePercent === 0
        ? 'Same as previous month'
        : `${Math.abs(metrics.changePercent)}% ${metrics.changePercent > 0 ? 'more' : 'less'} than previous month`;
  }

  let budgetSummary = 'No budgets set';
  let budgetHint = 'Set limits on the Budgets page';
  if (metrics && metrics.totalBudgets > 0) {
    budgetSummary =
      metrics.overBudgetCount === 0
        ? 'All budgets on track'
        : `${metrics.overBudgetCount} of ${metrics.totalBudgets} over limit`;
    budgetHint = `${metrics.totalBudgets} active ${metrics.totalBudgets === 1 ? 'budget' : 'budgets'} this month`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Sparkles size={22} className="text-emerald-600" aria-hidden="true" />
            AI Insights
          </h1>
          <p className="text-sm text-slate-500">Spending patterns and personalized tips for {formatMonth(month)}</p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="insights-month" className="label">
              Month
            </label>
            <input
              id="insights-month"
              type="month"
              max={thisMonth}
              value={month}
              onChange={(event) => event.target.value && setMonth(event.target.value)}
              className="input"
            />
          </div>

          <button
            type="button"
            onClick={advice.reload}
            disabled={advice.loading}
            className="btn-secondary gap-1.5 py-2"
          >
            <RefreshCw size={15} className={advice.loading ? 'animate-spin' : ''} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {advice.loading && <Loading label="Analyzing your spending patterns…" />}
      {advice.error && <ErrorMessage message={advice.error} onRetry={advice.reload} />}

      {data && !data.hasData && (
        <div className="card">
          <EmptyState title={`No expenses in ${formatMonth(month)}`}>
            <Link to="/expenses" className="font-medium text-emerald-700 hover:underline">
              Add a few expenses
            </Link>{' '}
            to unlock AI pattern analysis and budgeting advice.
          </EmptyState>
        </div>
      )}

      {data && data.hasData && metrics && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <MetricCard
              label="Total spent"
              value={formatKes(metrics.totalSpentKes)}
              hint={`${metrics.expenseCount} ${metrics.expenseCount === 1 ? 'expense' : 'expenses'} · ${monthComparison}`}
            />
            <MetricCard
              label="Weekday vs. weekend pace"
              value={`${formatKes(metrics.weekendAvgPerDayKes)}/day wknd`}
              hint={`vs. ${formatKes(metrics.weekdayAvgPerDayKes)}/day on weekdays`}
            />
            <MetricCard label="Budget status" value={budgetSummary} hint={budgetHint} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="card" aria-labelledby="ai-patterns">
              <h2 id="ai-patterns" className="mb-3 flex items-center gap-2 font-semibold">
                <TrendingUp size={18} className="text-emerald-600" aria-hidden="true" />
                Spending patterns
              </h2>
              <ul className="space-y-3 text-sm text-slate-700">
                {data.patterns.map((pattern, index) => (
                  <li key={index} className="flex gap-2.5 rounded-lg bg-slate-50 p-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-800">
                      {index + 1}
                    </span>
                    <span>{pattern}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card" aria-labelledby="ai-tips">
              <h2 id="ai-tips" className="mb-3 flex items-center gap-2 font-semibold">
                <Lightbulb size={18} className="text-amber-500" aria-hidden="true" />
                Budgeting advice
              </h2>
              <ul className="space-y-3 text-sm text-slate-700">
                {data.tips.map((tip, index) => (
                  <li key={index} className="flex gap-2.5 rounded-lg bg-emerald-50/60 p-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-semibold text-white">
                      {index + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="space-y-1">
            {updatedAt && (
              <p role="status" className="text-xs text-slate-400">
                Insights updated at {updatedAt}
              </p>
            )}
            <p className="text-xs text-slate-400">
              Generated from aggregated monthly totals only; individual expense descriptions are never shared for advice.
            </p>
          </div>
        </>
      )}

      {data && !data.hasData && updatedAt && (
        <p role="status" className="text-xs text-slate-400">
          Insights updated at {updatedAt}
        </p>
      )}
    </div>
  );
}
