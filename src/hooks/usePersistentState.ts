import { useEffect, useState } from 'react';
import { storageService } from '../services/storage.service';

export function usePersistentState<T>(key: string, initialValue: T) {
  const [state, setState] = useState<T>(() => storageService.get<T>(key, initialValue));

  useEffect(() => {
    storageService.set<T>(key, state);
  }, [key, state]);

  return [state, setState] as const;
}
