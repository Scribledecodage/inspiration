import { useMemo } from 'react';
import { query, where } from 'firebase/firestore';
import { useCollection } from '@lib/hooks/useCollection';
import { usersCollection } from '@lib/firebase/collections';
import { AI_USERNAME } from '@lib/mentions';
import type { User } from '@lib/types/user';

export type MentionSuggestion = {
  /** Ce qui est inséré dans le texte. */
  username: string;
  /** Nom affiché. */
  name: string;
  photoURL?: string | null;
  verified?: boolean;
};

/** Nombre de personnes proposées. */
const LIMIT = 6;

/**
 * Les suggestions de mention.
 *
 * On ne propose que de vraies personnes : l'ancien compte de l'assistant est
 * volontairement écarté, même s'il existe encore dans la base.
 */
export function useMentionSuggestions(search: string): MentionSuggestion[] {
  const needle = search.trim().toLowerCase();

  /* Une recherche vide ne coûte aucune lecture : on ne propose rien tant
     qu'aucun caractère n'est tapé. */
  const { data: users, loading } = useCollection<User>(
    query(
      usersCollection,
      where('username', '>=', needle),
      where('username', '<=', `${needle}\uf8ff`)
    ),
    { allowNull: true, disabled: needle.length === 0 }
  );

  return useMemo(() => {
    if (loading) return [];

    const suggestions: MentionSuggestion[] = [];

    (users ?? []).slice(0, LIMIT).forEach((user) => {
      if (user.username?.toLowerCase() === AI_USERNAME) return;

      suggestions.push({
        name: user.name,
        photoURL: user.photoURL,
        username: user.username,
        verified: user.verified
      });
    });

    return suggestions;
  }, [users, loading]);
}
