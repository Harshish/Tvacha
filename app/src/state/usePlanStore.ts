import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { Occurrence, Plan } from '@/domain/types';
import { useServices } from '@/services/ServicesProvider';

export type CommitOptions = {
  // Write just this occurrence instead of the whole plan.
  occurrence?: Occurrence;
  // Re-sync phone reminders after saving; 'enable' may ask for notification permission.
  reminders?: 'refresh' | 'enable';
  // Confirmation shown once saved.
  toast?: string;
  // Runs once saved (and reminders synced), such as closing a sheet or leaving an editor.
  done?: () => void;
};

export type Commit = (next: Plan, options?: CommitOptions) => void;

const messages = {
  open: 'Could not open your saved plan. Reopen Tvacha to retry. No data was changed.',
  save: 'Could not save. Your previous plan is unchanged. Try again.',
  tooLarge: 'This change is too large to save. Your previous plan is unchanged.',
  reminders: 'Could not update phone reminders. Reopen Tvacha to retry. Your plan is saved.',
};

// The saved plan and the one way to change it. Writes are serialised: while one is in flight, `saving` is true and
// further commits are ignored. The in-memory plan only changes once the write succeeded.
export function usePlanStore({
  onSaved,
  onToast,
}: {
  onSaved: () => void;
  onToast: (text: string) => void;
}) {
  const { plans, reminders } = useServices();
  const [plan, setPlan] = useState<Plan>();
  const saved = useRef<Plan>(undefined);
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  const [error, setError] = useState('');
  const [reminderWarning, setReminderWarning] = useState('');
  const reminderQueue = useRef(Promise.resolve());

  // Reminder syncs run one after another, so a slow one can never overwrite a newer schedule.
  function refreshReminders(next: Plan, askPermission = false) {
    reminderQueue.current = reminderQueue.current.then(async () => {
      try {
        setReminderWarning(await reminders.sync(next, askPermission));
      } catch {
        setReminderWarning(messages.reminders);
      }
    });
    return reminderQueue.current;
  }

  useEffect(() => {
    let active = true;
    plans.read().then(
      next => {
        if (!active) return;
        saved.current = next;
        setPlan(next);
        void refreshReminders(next);
      },
      () => {
        if (active) setError(messages.open);
      },
    );
    // Coming back to the app may follow a permission change in phone settings.
    const state = AppState.addEventListener('change', status => {
      if (status === 'active' && saved.current) void refreshReminders(saved.current);
    });
    return () => {
      active = false;
      state.remove();
    };
    // Load once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resolves to an error message when nothing was written.
  async function persist(next: Plan, { occurrence, reminders: sync, toast, done }: CommitOptions) {
    const written = await (occurrence ? plans.writeOccurrence(occurrence) : plans.writePlan(next));
    if (!written) return messages.tooLarge;
    saved.current = next;
    setPlan(next);
    onSaved();
    if (sync) await refreshReminders(next, sync === 'enable');
    done?.();
    if (toast) onToast(toast);
    return undefined;
  }

  // No try/finally here: the React Compiler can't yet lower `finally`, and it would skip this whole hook.
  async function run(next: Plan, options: CommitOptions) {
    if (writing.current) return;
    writing.current = true;
    setSaving(true);
    setError('');
    const failure = await persist(next, options).catch(() => messages.save);
    writing.current = false;
    setSaving(false);
    if (failure) setError(failure);
  }

  const commit: Commit = (next, options = {}) => {
    void run(next, options);
  };

  return { plan, saving, error, reminderWarning, commit, isWriting: () => writing.current };
}
