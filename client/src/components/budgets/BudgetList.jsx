import { useState } from 'react';
import { ErrorMessage } from '../ui/Feedback.jsx';
import { deleteBudget } from '../../services/budgets.js';
import { formatKes } from '../../utils/formatCurrency.js';

const barColor = { ok: 'bg-emerald-500', warning: 'bg-amber-500', over: 'bg-red-500' };

function statusText(item) {
  if (item.status === 'over') return `Over by ${formatKes(-item.remainingKes)}`;
  if (item.status === 'warning') return `${formatKes(item.remainingKes)} left, nearly used up`;
  return `${formatKes(item.remainingKes)} left`;
}

export default function BudgetList({ items, onChanged }) {
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  async function handleDelete(item) {
    if (!window.confirm(`Remove the ${item.categoryName} budget?`)) return;

    setError('');
    setBusyId(item.id);
    try {
      await deleteBudget(item.id);
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {error && <ErrorMessage message={error} />}

      <ul className="space-y-4">
        {items.map((item) => (
          <li key={item.id}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-medium">{item.categoryName}</p>
              <p className="text-sm text-slate-600">
                {formatKes(item.spentKes)} <span className="text-slate-400">of</span> {formatKes(item.limitKes)}
              </p>
            </div>

            <div
              role="progressbar"
              aria-label={`${item.categoryName} budget used`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.min(100, Math.round(item.percentUsed))}
              className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100"
            >
              <div
                className={`h-full rounded-full ${barColor[item.status]}`}
                style={{ width: `${Math.min(100, item.percentUsed)}%` }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between text-xs">
              <p className={item.status === 'over' ? 'font-medium text-red-600' : 'text-slate-500'}>
                {item.percentUsed}% used · {statusText(item)}
              </p>
              <button
                type="button"
                className="btn-danger"
                disabled={busyId === item.id}
                onClick={() => handleDelete(item)}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}