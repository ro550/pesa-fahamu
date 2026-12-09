import { useState } from 'react';
import ExpenseForm from '../components/expenses/ExpenseForm.jsx';
import ExpenseList from '../components/expenses/ExpenseList.jsx';
import { EmptyState, ErrorMessage, Loading } from '../components/ui/Feedback.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { listCategories } from '../services/categories.js';
import { listExpenses } from '../services/expenses.js';

const PAGE_SIZE = 10;

export default function Expenses() {
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);

  const categories = useFetch(listCategories);
  const expenses = useFetch(() => listExpenses({ categoryId, page, pageSize: PAGE_SIZE }), [categoryId, page]);

  const categoryList = categories.data?.categories ?? [];
  const totalPages = expenses.data ? Math.max(1, Math.ceil(expenses.data.total / PAGE_SIZE)) : 1;

  // After adding an expense, go back to page 1 where the newest one shows up.
  function handleCreated() {
    if (page === 1) expenses.reload();
    else setPage(1);
  }

  function handleFilterChange(value) {
    setCategoryId(value);
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Expenses</h1>

      {categories.error && <ErrorMessage message={categories.error} onRetry={categories.reload} />}
      {categories.data && <ExpenseForm categories={categoryList} onCreated={handleCreated} />}

      <section className="card" aria-labelledby="all-expenses">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="all-expenses" className="font-semibold">
            Your expenses
          </h2>

          <div className="flex items-center gap-2">
            <label htmlFor="filter" className="text-sm text-slate-600">
              Category
            </label>
            <select
              id="filter"
              className="input w-auto py-1.5"
              value={categoryId}
              onChange={(event) => handleFilterChange(event.target.value)}
            >
              <option value="">All</option>
              {categoryList.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {expenses.loading && <Loading />}
        {expenses.error && <ErrorMessage message={expenses.error} onRetry={expenses.reload} />}

        {expenses.data &&
          (expenses.data.items.length === 0 ? (
            <EmptyState title="No expenses found">
              {categoryId ? 'Try another category.' : 'Add your first expense above.'}
            </EmptyState>
          ) : (
            <>
              <ExpenseList items={expenses.data.items} categories={categoryList} onChanged={expenses.reload} />

              <div className="mt-4 flex items-center justify-between text-sm">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <span className="text-slate-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            </>
          ))}
      </section>
    </div>
  );
}