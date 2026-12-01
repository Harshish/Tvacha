import { useEffect, useState } from 'react';

import type { LibraryRecipe } from '@/domain/library';
import { useServices } from '@/services/ServicesProvider';

export type Library = {
  status: 'loading' | 'ready' | 'unavailable';
  recipes: LibraryRecipe[];
  retry: () => void;
};

/** The Tvacha recipes, fetched once per launch; `retry` asks again after a failure. */
export function useLibrary(): Library {
  const { catalog } = useServices();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<Omit<Library, 'retry'>>({ status: 'loading', recipes: [] });
  useEffect(() => {
    let active = true;
    catalog.fetch().then(
      recipes => {
        if (active) setState({ status: 'ready', recipes });
      },
      error => {
        if (__DEV__)
          console.warn(`Tvacha recipes did not load from ${catalog.describe()}: ${error}`);
        if (active) setState(current => ({ ...current, status: 'unavailable' }));
      },
    );
    return () => {
      active = false;
    };
  }, [attempt, catalog]);
  const retry = () => {
    setState(current => ({ ...current, status: 'loading' }));
    setAttempt(n => n + 1);
  };
  return { ...state, retry };
}
