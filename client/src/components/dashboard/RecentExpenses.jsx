
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorMessage, Loading } from '../ui/Feedback.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { listExpenses } from '../../services/expenses.js';
import { categoryColor } from '../../utils/categoryColors.js';
import { formatDate, formatMonth } from '../../utils/dates.js';
import { formatKes } from '../../utils/formatCurrency.js';

// The latest five expenses in the chosen month.
export default function RecentExpenses({ month, refreshKey }) {
  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = String(new Date(year, monthNumber, 0).getDate()).padStart(2, '0');

  const expenses = useFetch(
    () => listExpenses({ from: `${month}-01`, to: `${month}-${lastDay}`, pageSize: 5 }),
    [month, refreshKey],
  );

  return (
    <section className="card" aria-labelledby="recent-expenses">
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <h2 id="recent-expenses" className="font-semibold">
            Recent Expenses
          </h2>
          <p className="text-sm text-slate-500">Latest entries in {formatMonth(month)}</p>
        </div>
        <Link to="/expenses" className="flex items-center gap-1 text-sm font-medium text-emerald-700 hover:underline">
          View all
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {expenses.loading && <Loading />}
      {expenses.error && <ErrorMessage message={expenses.error} onRetry={expenses.reload} />}

      {expenses.data &&
        (expenses.data.items.length === 0 ? (
          <EmptyState title={`No expenses in ${formatMonth(month)}`} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {expenses.data.items.map((expense) => (
              <li key={expense.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{expense.description}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                    <span>{formatDate(expense.date)}</span>
                    <span className="flex items-center gap-1">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: categoryColor(expense.category.name) }}
                      />
                      {expense.category.name}
                    </span>
                  </p>
                </div>
                <p className="font-semibold tabular-nums">{formatKes(expense.amountKes)}</p>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}
