import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { errorFeedback, successFeedback } from '@/lib/haptics';
import { useAuth } from '@/context/auth';
import { usePersistentTransactions } from '@/context/persistentTransactions';

export function useDeletePersistentTransactionViewModel(id: string, onDeleted?: () => void) {
  const { user } = useAuth();
  const transactions = usePersistentTransactions();
  const userId = user?.id ?? null;
  const identity = `${userId}:${id}`;
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lifecycle = useRef<object | null>(null);
  const pending = useRef<object | null>(null);
  const latest = useRef({ identity, transactions });
  latest.current = { identity, transactions };

  useEffect(() => {
    const token = {};
    lifecycle.current = token;
    pending.current = null;
    setIsDeleting(false);
    setError(null);
    return () => {
      if (lifecycle.current === token) {
        lifecycle.current = null;
        pending.current = null;
      }
    };
  }, [identity]);

  function requestDelete() {
    const token = lifecycle.current;
    const current = latest.current.transactions;
    if (!token || pending.current || !userId || latest.current.identity !== identity || current.isLoading || current.isSaving) return;
    if (!current.transactions.some((item) => item.id === id && item.userId === userId)) {
      void errorFeedback();
      setError('Transaction is unavailable. Refresh transactions and try again.');
      return;
    }
    const request = {};
    pending.current = request;
    setError(null);
    const isCurrent = () => lifecycle.current === token && latest.current.identity === identity;
    let confirmed = false;
    const cancel = () => {
      if (!confirmed && isCurrent() && pending.current === request) pending.current = null;
    };

    async function confirm() {
      if (confirmed || !isCurrent() || pending.current !== request) return;
      confirmed = true;
      const context = latest.current.transactions;
      try {
        if (context.isLoading || context.isSaving || !context.transactions.some((item) => item.id === id && item.userId === userId)) {
          throw new Error('Transaction is unavailable.');
        }
        setIsDeleting(true);
        await context.deleteTransaction(id);
        if (isCurrent()) {
          void successFeedback();
          onDeleted?.();
        }
      } catch {
        if (isCurrent()) {
          void errorFeedback();
          setError('Unable to delete transaction. Please try again.');
        }
      } finally {
        if (isCurrent() && pending.current === request) {
          pending.current = null;
          setIsDeleting(false);
        }
      }
    }

    Alert.alert('Delete transaction?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel', onPress: cancel },
      { text: 'Delete', style: 'destructive', onPress: () => { void confirm(); } },
    ], { cancelable: true, onDismiss: () => { if (!confirmed) cancel(); } });
  }

  return { requestDelete, isDeleting, error, isDisabled: isDeleting || transactions.isLoading || transactions.isSaving };
}
