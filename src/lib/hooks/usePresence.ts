import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { usersCollection } from '@lib/firebase/collections';

const ONLINE_WINDOW_MS = 135_000;
const REFRESH_MS = 15_000;

/** Observe un heartbeat récent et rafraîchit l'état même sans nouveau snapshot. */
export function usePresence(userId?: string): boolean {
  const [lastActiveAt, setLastActiveAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!userId) {
      setLastActiveAt(null);
      return;
    }

    return onSnapshot(
      doc(usersCollection, userId),
      (snapshot) => {
        const value = snapshot.data()?.lastActiveAt;
        setLastActiveAt(typeof value === 'number' ? value : null);
      },
      () => setLastActiveAt(null)
    );
  }, [userId]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, []);

  return lastActiveAt !== null && now - lastActiveAt < ONLINE_WINDOW_MS;
}
