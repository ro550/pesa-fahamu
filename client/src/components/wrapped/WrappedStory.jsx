import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate, formatMonth, todayString } from '../../utils/dates.js';
import { formatKes } from '../../utils/formatCurrency.js';

const Label = ({ children }) => <p className="text-sm font-medium tracking-wide text-white/80 uppercase">{children}</p>;
const Big = ({ children }) => <p className="mt-3 text-5xl font-extrabold tracking-tight break-words sm:text-6xl">{children}</p>;
const Small = ({ children }) => <p className="mt-4 text-lg text-white/90">{children}</p>;

function previousMonth(month) {
  const d = new Date(`${month}-01T00:00:00`);
  d.setMonth(d.getMonth() - 1);
  return d.toLocaleDateString('en-CA').slice(0, 7);
}

// Turns the month's numbers into a list of slides: { background, content }.
function buildSlides(month, { breakdown, trend, budgets, expenses }) {
  const [year, monthNumber] = month.split('-').map(Number);
  const isCurrent = month === todayString().slice(0, 7);
  const days = isCurrent ? Number(todayString().slice(8, 10)) : new Date(year, monthNumber, 0).getDate();

  const total = breakdown.totalKes;
  const top = breakdown.categories[0];
  const previous = trend.months.find((item) => item.month === previousMonth(month));
  const biggest = expenses.items.reduce((max, item) => (!max || item.amountKes > max.amountKes ? item : max), null);
  const over = budgets.items.filter((item) => item.status === 'over');
  const kept = budgets.items.length - over.length;

  let comparison = null;
  if (previous && previous.totalKes > 0) {
    const change = Math.round(((total - previous.totalKes) / previous.totalKes) * 100);
    const name = formatMonth(previousMonth(month)).split(' ')[0];
    comparison =
      change === 0
        ? `The same as ${name}.`
        : `${Math.abs(change)}% ${change > 0 ? 'more' : 'less'} than ${name}.`;
  }

  return [
    {
      background: 'from-emerald-700 to-teal-900',
      content: (
        <>
          <Label>Your month, wrapped</Label>
          <Big>{formatMonth(month)}</Big>
          <Small>Let's see where your money went.</Small>
        </>
      ),
    },
    {
      background: 'from-violet-700 to-indigo-900',
      content: (
        <>
          <Label>You spent</Label>
          <Big>{formatKes(total)}</Big>
          <Small>
            Across {expenses.total} expenses, about {formatKes(Math.round(total / days))} a day.
          </Small>
          {comparison && <Small>{comparison}</Small>}
        </>
      ),
    },
    {
      background: 'from-orange-600 to-red-800',
      content: (
        <>
          <Label>Your top category</Label>
          <Big>{top.name}</Big>
          <Small>
            {formatKes(top.totalKes)}, {top.percent}% of everything you spent.
          </Small>
          {breakdown.categories.length > 1 && (
            <ol className="mt-5 space-y-1 text-white/90">
              {breakdown.categories.slice(1, 3).map((category, index) => (
                <li key={category.categoryId}>
                  {index + 2}. {category.name} <span className="text-white/70">· {formatKes(category.totalKes)}</span>
                </li>
              ))}
            </ol>
          )}
        </>
      ),
    },
    {
      background: 'from-pink-700 to-rose-900',
      content: biggest && (
        <>
          <Label>Your biggest expense</Label>
          <Big>{formatKes(biggest.amountKes)}</Big>
          <Small>{biggest.description}</Small>
          <p className="mt-1 text-white/70">
            {biggest.category.name} · {formatDate(biggest.date)}
          </p>
        </>
      ),
    },
    {
      background: 'from-sky-700 to-blue-900',
      content:
        budgets.items.length === 0 ? (
          <>
            <Label>Your budgets</Label>
            <Big>None set</Big>
            <Small>Set a few budgets and next month's wrap will show how you did.</Small>
          </>
        ) : (
          <>
            <Label>Your budgets</Label>
            <Big>
              {kept} of {budgets.items.length}
            </Big>
            <Small>budgets stayed within their limit.</Small>
            {over.length > 0 && (
              <p className="mt-3 text-white/80">
                Over: {over.map((item) => `${item.categoryName} (by ${formatKes(-item.remainingKes)})`).join(', ')}.
              </p>
            )}
          </>
        ),
    },
    {
      background: 'from-emerald-700 to-teal-900',
      content: (
        <>
          <Label>That's a wrap</Label>
          <Big>Nice work.</Big>
          <Small>Next month, keep an eye on {top.name}.</Small>
          <Link
            to="/"
            className="mt-6 self-start rounded-lg bg-white px-4 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
          >
            Back to dashboard
          </Link>
        </>
      ),
    },
  ];
}

export default function WrappedStory({ month, data }) {
  const slides = buildSlides(month, data);
  const [index, setIndex] = useState(0);

  const goNext = () => setIndex((i) => Math.min(i + 1, slides.length - 1));
  const goBack = () => setIndex((i) => Math.max(i - 1, 0));

  // Left and right arrow keys move through the slides.
  useEffect(() => {
    function onKey(event) {
      if (event.key === 'ArrowRight') setIndex((i) => Math.min(i + 1, slides.length - 1));
      if (event.key === 'ArrowLeft') setIndex((i) => Math.max(i - 1, 0));
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slides.length]);

  const slide = slides[index];
  const isLast = index === slides.length - 1;

  return (
    <div>
      <div className="mb-3 flex gap-1.5" aria-hidden="true">
        {slides.map((item, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i <= index ? 'bg-emerald-600' : 'bg-slate-200'}`} />
        ))}
      </div>

      <div
        key={index}
        className={`wrapped-in flex min-h-[26rem] flex-col justify-center rounded-2xl bg-gradient-to-br ${slide.background} p-8 text-white shadow-lg sm:p-12`}
        aria-live="polite"
      >
        {slide.content}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <button type="button" className="btn-secondary gap-1" onClick={goBack} disabled={index === 0}>
          <ChevronLeft size={16} aria-hidden="true" />
          Back
        </button>
        <span className="text-sm text-slate-500">
          {index + 1} of {slides.length}
        </span>
        {isLast ? (
          <button type="button" className="btn-secondary gap-1" onClick={() => setIndex(0)}>
            <RotateCcw size={14} aria-hidden="true" />
            Replay
          </button>
        ) : (
          <button type="button" className="btn-primary gap-1" onClick={goNext}>
            Next
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}