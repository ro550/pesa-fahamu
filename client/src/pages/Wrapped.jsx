import { useState } from 'react';
import { Link } from 'react-router-dom';
import AiSummaryCard from '../components/wrapped/AiSummaryCard.jsx';
import WrappedStory from '../components/wrapped/WrappedStory.jsx';
import { EmptyState, ErrorMessage, Loading } from '../components/ui/Feedback.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { getBreakdown, getTrend } from '../services/analytics.js';
import { listBudgets } from '../services/budgets.js';
import { listExpenses } from '../services/expenses.js';
import { currentMonthString, formatMonth } from '../utils/dates.js';

// Fetches everything the story needs in one go, using endpoints that already exist.
function loadWrapped(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = String(new Date(year, monthNumber, 0).getDate()).padStart(2, '0');

  return Promise.all([
    getBreakdown(month),
    getTrend(6),
    listBudgets(month),
    listExpenses({ from: `${month}-01`, to: `${month}-${lastDay}`, pageSize: 100 }),
  ]).then(([breakdown, trend, budgets, expenses]) => ({ breakdown, trend, budgets, expenses }));
}

export default function Wrapped() {
  const thisMonth = currentMonthString();
  const [month, setMonth] = useState(thisMonth);
  const wrapped = useFetch(() => loadWrapped(month), [month]);

  const hasSpending = wrapped.data && wrapped.data.breakdown.categories.length > 0;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Month Wrapped</h1>
          <p className="text-sm text-slate-500">A quick look back at {formatMonth(month)}</p>
        </div>

        <div>
          <label htmlFor="wrapped-month" className="label">
            Month
          </label>
          <input
            id="wrapped-month"
            type="month"
            max={thisMonth}
            value={month}
            onChange={(event) => event.target.value && setMonth(event.target.value)}
            className="input"
          />
        </div>
      </div>

      {wrapped.loading && <Loading />}
      {wrapped.error && <ErrorMessage message={wrapped.error} onRetry={wrapped.reload} />}

      {wrapped.data &&
        (hasSpending ? (
          <>
            <WrappedStory key={month} month={month} data={wrapped.data} />
            <AiSummaryCard key={`summary-${month}`} month={month} />
          </>
        ) : (
          <div className="card">
            <EmptyState title={`No expenses in ${formatMonth(month)}`}>
              <Link to="/expenses" className="font-medium text-emerald-700 hover:underline">
                Add an expense
              </Link>{' '}
              and come back for your wrap.
            </EmptyState>
          </div>
        ))}
    </div>
  );
}