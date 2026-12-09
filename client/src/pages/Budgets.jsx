import { useState } from 'react';
import BudgetForm from '../components/budgets/BudgetForm.jsx';
import BudgetList from '../components/budgets/BudgetList.jsx';
import { EmptyState, ErrorMessage, Loading } from '../components/ui/Feedback.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { listBudgets } from '../services/budgets.js';
import { listCategories } from '../services/categories.js';
import { currentMonthString, formatMonth } from '../utils/dates.js';
import { formatKes } from '../utils/formatCurrency.js';

export default function Budgets() {
  const [month, setMonth] = useState(currentMonthString());

  const categories = useFetch(listCategories);
  const budgets = useFetch(() => listBudgets(month), [month]);

  const data = budgets.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Budgets</h1>
          <p className="text-sm text-slate-500">{formatMonth(month)}</p>
        </div>

        <div>
          <label htmlFor="budget-month" className="label">
            Month
          </label>
          <input
            id="budget-month"
            type="month"
            value={month}
            onChange={(event) => event.target.value && setMonth(event.target.value)}
            className="input"
          />
        </div>
      </div>

      {categories.error && <ErrorMessage message={categories.error} onRetry={categories.reload} />}
      {categories.data && (
        <BudgetForm categories={categories.data.categories} month={month} onSaved={budgets.reload} />
      )}

      <section className="card" aria-labelledby="budget-progress">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="budget-progress" className="font-semibold">
            Progress
          </h2>
          {data && data.items.length > 0 && (
            <p className="text-sm text-slate-600">
              {formatKes(data.totalSpentKes)} spent of {formatKes(data.totalLimitKes)} budgeted
            </p>
          )}
        </div>

        {budgets.loading && <Loading />}
        {budgets.error && <ErrorMessage message={budgets.error} onRetry={budgets.reload} />}

        {data &&
          (data.items.length === 0 ? (
            <EmptyState title={`No budgets for ${formatMonth(month)}`}>
              Pick a category above and set a limit to start tracking.
            </EmptyState>
          ) : (
            <BudgetList items={data.items} onChanged={budgets.reload} />
          ))}
      </section>
    </div>
  );
}