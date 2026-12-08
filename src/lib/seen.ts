/* Repères de lecture des sections.

   Une pastille doit signaler ce qui n'a pas encore été vu, puis disparaître
   dès que la section est ouverte — sans recharger la page. On garde donc un
   horodatage local par compte : tout ce qui est plus ancien est considéré
   comme vu, même si le document Firestore reste « non lu » pour la liste. */

export const MESSAGES_SEEN_EVENT = 'netblog:messages-seen';

function getStorageKey(userId: string): string {
  return `netblog:messages-seen:${userId}`;
}

export function getMessagesSeenAt(userId?: string | null): number {
  if (!userId || typeof window === 'undefined') return 0;

  const value = Number(localStorage.getItem(getStorageKey(userId)));
  return Number.isFinite(value) ? value : 0;
}

export function markMessagesSeen(userId?: string | null): void {
  if (!userId || typeof window === 'undefined') return;

  const value = Date.now();
  localStorage.setItem(getStorageKey(userId), String(value));
  window.dispatchEvent(
    new CustomEvent(MESSAGES_SEEN_EVENT, { detail: { userId, value } })
  );
}
