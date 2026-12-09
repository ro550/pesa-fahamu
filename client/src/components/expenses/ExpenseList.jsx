import { useState } from 'react';
import { ErrorMessage } from '../ui/Feedback.jsx';
import { deleteExpense, updateExpense } from '../../services/expenses.js';
import { categoryColor } from '../../utils/categoryColors.js';
import { formatDate } from '../../utils/dates.js';
import { formatKes } from '../../utils/formatCurrency.js';

export default function ExpenseList({ items, categories, onChanged }) {
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  // Runs a change (edit or delete) for one expense, then refreshes the list.
  async function run(id, action) {
    setError('');
    setBusyId(id);
    try {
      await action();
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  function handleCategoryChange(expense, categoryId) {
    run(expense.id, () => updateExpense(expense.id, { categoryId: Number(categoryId) }));
  }

  function handleDelete(expense) {
    if (!window.confirm(`Delete "${expense.description}"?`)) return;
    run(expense.id, () => deleteExpense(expense.id));
  }

  return (
    <div className="space-y-3">
      {error && <ErrorMessage message={error} />}

      <ul className="divide-y divide-slate-100">
        {items.map((expense) => (
          <li key={expense.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
            <div className="min-w-0 flex-1 basis-48">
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
                {expense.aiCategorized && (
                  <span
                    className="rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700"
                    title="The category was chosen by AI"
                  >
                    AI
                  </span>
                )}
              </p>
            </div>

            <p className="font-semibold tabular-nums">{formatKes(expense.amountKes)}</p>

            <div className="flex items-center gap-1">
              <select
                aria-label={`Change category for ${expense.description}`}
                className="input w-auto py-1.5"
                value={expense.category.id}
                disabled={busyId === expense.id}
                onChange={(event) => handleCategoryChange(expense, event.target.value)}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn-danger"
                disabled={busyId === expense.id}
                onClick={() => handleDelete(expense)}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}