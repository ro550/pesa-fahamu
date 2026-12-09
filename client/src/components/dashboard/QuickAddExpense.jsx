
import { useState } from 'react';
import { createExpense } from '../../services/expenses.js';
import { useFetch } from '../../hooks/useFetch.js';
import { listCategories } from '../../services/categories.js';
import { todayString } from '../../utils/dates.js';

// A one-line form for adding today's expense without leaving the dashboard.
// The category defaults to AI selection, but users can choose one manually.
export default function QuickAddExpense({ onAdded }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState(''); // '' means "let the AI choose"
  const categories = useFetch(listCategories);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);

    try {
      const expense = {
        description,
        amountKes: Number(amount),
        date: todayString(),
      };

      if (categoryId) expense.categoryId = Number(categoryId);

      const { expense: saved } = await createExpense(expense);
      setNotice(`Saved under ${saved.category.name}${saved.aiCategorized ? ' (chosen by AI)' : ''}.`);

      setDescription('');
      setAmount('');
      setCategoryId('');

      onAdded();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card" aria-label="Quick add expense">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="quick-description" className="label">
            Quick add
          </label>
          <input
            id="quick-description"
            className="input"
            type="text"
            required
            maxLength={200}
            placeholder="e.g. Lunch at Java"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>

        <div className="sm:w-36">
          <label htmlFor="quick-amount" className="label">
            Amount (KES)
          </label>
          <input
            id="quick-amount"
            className="input"
            type="number"
            inputMode="decimal"
            required
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </div>

        <div className="sm:w-44">
          <label htmlFor="quick-category" className="label">
            Category
          </label>
          <select
            id="quick-category"
            className="input"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            <option value="">Auto (AI picks)</option>
            {(categories.data?.categories ?? []).map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? (categoryId ? 'Saving…' : 'Categorizing…') : 'Add'}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {notice && (
        <p role="status" className="mt-3 text-sm text-emerald-700">
          {notice}
        </p>
      )}
    </form>
  );
}
