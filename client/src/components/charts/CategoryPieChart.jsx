import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { categoryColor } from '../../utils/categoryColors.js';
import { formatKes } from '../../utils/formatCurrency.js';

// A donut chart plus a legend that also shows the amounts, so colour is never the only clue.
export default function CategoryPieChart({ categories }) {
  return (
    <div className="grid items-center gap-4 sm:grid-cols-2">
      <div className="h-56" role="img" aria-label="Spending by category">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={categories}
              dataKey="totalKes"
              nameKey="name"
              innerRadius={55}
              outerRadius={90}
              paddingAngle={2}
              stroke="none"
            >
              {categories.map((category) => (
                <Cell key={category.categoryId} fill={categoryColor(category.name)} />
              ))}
            </Pie>
            <Tooltip formatter={(value) => formatKes(value)} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="space-y-2 text-sm">
        {categories.map((category) => (
          <li key={category.categoryId} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: categoryColor(category.name) }}
              />
              {category.name}
            </span>
            <span className="text-right text-slate-600">
              {formatKes(category.totalKes)} <span className="text-slate-400">({category.percent}%)</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}