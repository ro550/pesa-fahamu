import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatMonth, shortMonth } from '../../utils/dates.js';
import { formatKes } from '../../utils/formatCurrency.js';

const shortAmount = (value) => (value >= 1000 ? `${value / 1000}k` : value);

// Bars for the last few months. The month being viewed is drawn in the accent colour.
export default function MonthlyTrendChart({ months, selectedMonth }) {
  const data = months.map((item) => ({ ...item, label: shortMonth(item.month) }));

  return (
    <div className="h-56" role="img" aria-label="Total spending per month">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={shortAmount} width={44} />
          <Tooltip
            cursor={{ fill: '#f1f5f9' }}
            formatter={(value) => formatKes(value)}
            labelFormatter={(_, payload) => (payload?.[0] ? formatMonth(payload[0].payload.month) : '')}
          />
          <Bar dataKey="totalKes" name="Spent" radius={[4, 4, 0, 0]}>
            {data.map((item) => (
              <Cell key={item.month} fill={item.month === selectedMonth ? '#059669' : '#a7f3d0'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}