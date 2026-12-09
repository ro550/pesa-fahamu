import { useState } from 'react';
import { ErrorMessage } from '../ui/Feedback.jsx';
import Field from '../ui/Field.jsx';
import { setBudget } from '../../services/budgets.js';
import { formatMonth } from '../../utils/dates.js';

export default function BudgetForm({ categories, month, onSaved }) {
  const [categoryId, setCategoryId] = useState('');
  const [limit, setLimit] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await setBudget({ categoryId: Number(categoryId), month, limitKes: Number(limit) });
      setLimit('');
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-4" aria-labelledby="set-budget">
      <div>
        <h2 id="set-budget" className="font-semibold">
          Set a budget for {formatMonth(month)}
        </h2>
        <p className="text-sm text-slate-500">Setting a limit for a category that already has one replaces it.</p>
      </div>

      {error && <ErrorMessage message={error} />}

      <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
        <div>
          <label htmlFor="budget-category" className="label">
            Category
          </label>
          <select
            id="budget-category"
            className="input"
            required
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            <option value="">Choose…</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <Field
          label="Limit (KES)"
          id="budget-limit"
          type="number"
          inputMode="decimal"
          required
          min="1"
          step="0.01"
          value={limit}
          onChange={(event) => setLimit(event.target.value)}
        />

        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Saving…' : 'Save budget'}
        </button>
      </div>
    </form>
  );
}