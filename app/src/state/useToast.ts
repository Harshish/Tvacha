import { useEffect, useState } from 'react';

import type { ToastMessage } from '@/ui/Toast';

const visibleMs = 2400;

// One confirmation at a time; a new one replaces the last and restarts its timer.
export function useToast() {
  const [toast, setToast] = useState<ToastMessage>();
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), visibleMs);
    return () => clearTimeout(timer);
  }, [toast]);
  return { toast, show: (text: string) => setToast({ text, id: Date.now() }) };
}
