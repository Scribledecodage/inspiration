import { useMemo } from 'react';
import Link from 'next/link';
import cn from 'clsx';
import { documentId, limit, orderBy, query } from 'firebase/firestore';
import { useAuth } from '@lib/context/auth-context';
import { useCollection } from '@lib/hooks/useCollection';
import { usersCollection } from '@lib/firebase/collections';
import { UserAvatar } from '@components/user/user-avatar';
import type { User } from '@lib/types/user';

/**
 * Carte « Abonnez-vous à 10 personnes pour commencer ».
 *
 * Elle reprend la colonne de droite de la référence : un titre, une rangée
 * d'avatars des personnes à découvrir, et un bouton vers la page « Qui
 * suivre ». La carte reste toujours affichée.
 */
export function SubscribeCard(): JSX.Element {
  const { user } = useAuth();

  const { data } = useCollection<User>(
    query(usersCollection, orderBy(documentId()), limit(10)),
    { allowNull: true }
  );

  const people = useMemo(
    () => (data ?? []).filter(({ id }) => id !== user?.id).slice(0, 10),
    [data, user?.id]
  );

  return (
    <section className='flex flex-col gap-3 rounded-2xl bg-main-sidebar-background p-4'>
      <h2 className='section-title leading-snug'>
        Abonnez-vous à 10 personnes pour commencer
      </h2>
      <div className='flex w-full items-center overflow-hidden'>
        {people.map((person, index) => (
          <UserAvatar
            alt={person.name}
            className={cn(
              '!self-center rounded-full ring-2 ring-main-sidebar-background transition-transform hover:z-10 hover:-translate-y-0.5',
              index > 0 && '-ml-2'
            )}
            gender={person.gender}
            key={person.id}
            size={28}
            src={person.photoURL}
            username={person.username}
          />
        ))}
      </div>
      <Link href='/people'>
        <a className='flex w-full items-center justify-center rounded-full bg-main-accent py-2 text-sm font-bold text-white transition hover:bg-main-accent/90'>
          Trouver des abonnements
        </a>
      </Link>
    </section>
  );
}
