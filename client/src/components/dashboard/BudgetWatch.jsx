
import { ArrowRight, CircleCheck, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorMessage, Loading } from '../ui/Feedback.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { listBudgets } from '../../services/budgets.js';
import { categoryColor } from '../../utils/categoryColors.js';
import { formatMonth } from '../../utils/dates.js';
import { formatKes } from '../../utils/formatCurrency.js';

const barColor = { ok: 'bg-emerald-500', warning: 'bg-amber-500', over: 'bg-red-500' };

function StatusPill({ item }) {
  if (item.status === 'over') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
        <TriangleAlert size={12} aria-hidden="true" />
        Over by {formatKes(-item.remainingKes)}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
      <CircleCheck size={12} aria-hidden="true" />
      {formatKes(item.remainingKes)} left
    </span>
  );
}

// The five budgets closest to (or past) their limit for the chosen month.
export default function BudgetWatch({ month, refreshKey }) {
  const budgets = useFetch(() => listBudgets(month), [month, refreshKey]);
  const items = budgets.data?.items.slice(0, 5) ?? [];

  return (
    <section className="card" aria-labelledby="budget-watch">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 id="budget-watch" className="font-semibold">
            Budget Watch
          </h2>
          <p className="text-sm text-slate-500">Top categories against monthly limits</p>
        </div>
        <Link to="/budgets" className="flex items-center gap-1 text-sm font-medium text-emerald-700 hover:underline">
          Manage
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {budgets.loading && <Loading />}
      {budgets.error && <ErrorMessage message={budgets.error} onRetry={budgets.reload} />}

      {budgets.data &&
        (items.length === 0 ? (
          <EmptyState title={`No budgets for ${formatMonth(month)}`}>
            <Link to="/budgets" className="font-medium text-emerald-700 hover:underline">
              Set your first budget
            </Link>
          </EmptyState>
        ) : (
          <ul className="space-y-4">
            {items.map((item) => (
              <li key={item.id}>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: categoryColor(item.categoryName) }}
                    />
                    {item.categoryName}
                    <StatusPill item={item} />
                  </span>
                  <span className="text-sm text-slate-600">
                    <span className="font-medium text-slate-900">{formatKes(item.spentKes)}</span> /{' '}
                    {formatKes(item.limitKes)}
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-label={`${item.categoryName} budget used`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(100, Math.round(item.percentUsed))}
                  className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"
                >
                  <div
                    className={`h-full rounded-full ${barColor[item.status]}`}
                    style={{ width: `${Math.min(100, item.percentUsed)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}
