/* Brouillons de publication.
 *
 * Ils restent sur l'appareil : le texte est rangé dans le stockage local du
 * navigateur (ou de la fenêtre de l'application de bureau), sans passer par
 * la base. Un brouillon restauré revient dans la zone de publication, puis
 * disparaît de la liste.
 */

const DRAFTS_KEY = 'netblog:drafts';
const MAX_DRAFTS = 20;

export type Draft = {
  id: string;
  text: string;
  createdAt: number;
};

function isDraft(value: unknown): value is Draft {
  if (!value || typeof value !== 'object') return false;

  const draft = value as Partial<Draft>;

  return (
    typeof draft.id === 'string' &&
    typeof draft.text === 'string' &&
    typeof draft.createdAt === 'number'
  );
}

export function readDrafts(): Draft[] {
  if (typeof window === 'undefined') return [];

  try {
    const stored = window.localStorage.getItem(DRAFTS_KEY);

    if (!stored) return [];

    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(isDraft).sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

function writeDrafts(drafts: Draft[]): Draft[] {
  if (typeof window === 'undefined') return drafts;

  try {
    window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
  } catch {
    /* Stockage plein ou bloqué : le brouillon reste affiché pour la
       session en cours, il ne sera simplement pas retrouvé plus tard. */
  }

  return drafts;
}

export function saveDraft(text: string): Draft[] {
  const trimmed = text.trim();

  if (!trimmed) return readDrafts();

  const draft: Draft = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    text: trimmed,
    createdAt: Date.now()
  };

  return writeDrafts([draft, ...readDrafts()].slice(0, MAX_DRAFTS));
}

export function removeDraft(id: string): Draft[] {
  return writeDrafts(readDrafts().filter((draft) => draft.id !== id));
}
