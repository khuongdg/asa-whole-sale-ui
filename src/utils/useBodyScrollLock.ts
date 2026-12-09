import { useEffect } from 'react';

let lockCount = 0;

/**
 * Locks document.body scroll while any modal/drawer is open.
 * Uses a reference counter so nested modals don't unlock prematurely.
 */
export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    lockCount += 1;
    if (lockCount === 1) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        document.body.style.overflow = '';
      }
    };
  }, [locked]);
}

