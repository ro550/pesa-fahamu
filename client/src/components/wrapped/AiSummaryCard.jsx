import { useState } from 'react';
import { RefreshCw, Sparkles, TriangleAlert } from 'lucide-react';
import { ErrorMessage, Loading } from '../ui/Feedback.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { generateMonthlySummary, getMonthlySummary } from '../../services/ai.js';
import { formatDate, formatMonth } from '../../utils/dates.js';

export default function AiSummaryCard({ month }) {
  const cached = useFetch(() => getMonthlySummary(month), [month]);
  const [generated, setGenerated] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [justUpdated, setJustUpdated] = useState(false);

  const summary = generated ?? cached.data?.summary ?? null;

  async function handleGenerate(force = false) {
    setGenerating(true);
    setGenError('');
    setJustUpdated(false);
    try {
      const result = await generateMonthlySummary(month, { force });
      setGenerated(result.summary);
      if (force) setJustUpdated(true);
    } catch (err) {
      setGenError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <section className="card space-y-3" aria-labelledby="ai-monthly-summary">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-emerald-600" aria-hidden="true" />
          <h2 id="ai-monthly-summary" className="font-semibold">
            AI Monthly Summary
          </h2>
        </div>

        {summary && (
          <button
            type="button"
            onClick={() => handleGenerate(true)}
            disabled={generating}
            className="btn-secondary gap-1.5"
          >
            <RefreshCw size={14} className={generating ? 'animate-spin' : ''} aria-hidden="true" />
            {generating ? 'Writing…' : 'Regenerate'}
          </button>
        )}
      </div>

      {cached.loading && <Loading label="Checking saved summary…" />}
      {cached.error && <ErrorMessage message={cached.error} onRetry={cached.reload} />}
      {genError && <ErrorMessage message={genError} onRetry={() => handleGenerate(Boolean(summary))} />}

      {!cached.loading && !cached.error && summary && (
        <>
          {summary.isStale && (
            <p className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
              <TriangleAlert size={13} aria-hidden="true" />
              Your spending changed since this summary was written. Regenerate for updated numbers.
            </p>
          )}

          <p className="text-sm leading-relaxed text-slate-700">{summary.aiSummary}</p>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>
              Saved on {formatDate(summary.createdAt.slice(0, 10))} for {formatMonth(month)}
            </span>
            {justUpdated && (
              <span role="status" className="font-medium text-emerald-700">
                Summary refreshed
              </span>
            )}
          </div>
        </>
      )}

      {!cached.loading && !cached.error && !summary && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-4">
          <p className="text-sm text-slate-600">
            Generate a concise AI narrative of your spending and budgets for {formatMonth(month)}.
          </p>
          <button
            type="button"
            onClick={() => handleGenerate(false)}
            disabled={generating}
            className="btn-primary gap-1.5"
          >
            <Sparkles size={15} aria-hidden="true" />
            {generating ? 'Writing summary…' : 'Generate AI Summary'}
          </button>
        </div>
      )}
    </section>
  );
}
