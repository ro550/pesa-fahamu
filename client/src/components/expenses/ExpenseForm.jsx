import { useState } from 'react';
import { ErrorMessage } from '../ui/Feedback.jsx';
import Field from '../ui/Field.jsx';
import { createExpense } from '../../services/expenses.js';
import { todayString } from '../../utils/dates.js';

export default function ExpenseForm({ categories, onCreated }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayString());
  const [categoryId, setCategoryId] = useState(''); // '' means "let the AI choose"
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);

    const expense = { description, amountKes: Number(amount), date };
    if (categoryId) expense.categoryId = Number(categoryId);

    try {
      const data = await createExpense(expense);
      const saved = data.expense;
      setNotice(`Saved under ${saved.category.name}${saved.aiCategorized ? ' (chosen by AI)' : ''}.`);
      setDescription('');
      setAmount('');
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-4" aria-labelledby="add-expense">
      <h2 id="add-expense" className="font-semibold">
        Add an expense
      </h2>

      {error && <ErrorMessage message={error} />}
      {notice && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}

      <Field
        label="What did you spend on?"
        id="description"
        type="text"
        required
        maxLength={200}
        placeholder="e.g. Lunch at Java, matatu to town, KPLC tokens"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Field
          label="Amount (KES)"
          id="amount"
          type="number"
          inputMode="decimal"
          required
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
        <Field
          label="Date"
          id="date"
          type="date"
          required
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
        <div>
          <label htmlFor="category" className="label">
            Category
          </label>
          <select
            id="category"
            className="input"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            <option value="">Auto (AI picks)</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button type="submit" disabled={submitting} className="btn-primary">
        {submitting ? (categoryId ? 'Saving…' : 'Categorizing…') : 'Add expense'}
      </button>
    </form>
  );
}