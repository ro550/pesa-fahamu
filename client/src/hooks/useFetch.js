
import { useCallback, useEffect, useState } from 'react';

// Reusable hook for fetching data and managing loading, error and reload states.
export function useFetch(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    // Prevent outdated requests from updating state after dependencies change.
    let cancelled = false;

    setLoading(true);
    setError('');

    fetcher()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [...deps, version]); // eslint-disable-line react-hooks/exhaustive-deps

  // Trigger a new fetch by incrementing the version state.
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return { data, error, loading, reload };
}
