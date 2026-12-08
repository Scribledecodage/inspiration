import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { limit, orderBy, query } from 'firebase/firestore';
import { useAuth } from '@lib/context/auth-context';
import { useCollection } from '@lib/hooks/useCollection';
import { usersCollection } from '@lib/firebase/collections';
import { getAvatarSrc, hasCustomAvatar } from '@lib/media';
import { DefaultAvatar } from '@components/user/default-avatar';
import { MaterialIcon } from '@components/ui/material-icon';
import type { User } from '@lib/types/user';

/* Nombre d'avatars empilés avant le « +N ». */
const AVATAR_COUNT = 4;
const CANDIDATE_LIMIT = 12;

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } }
};

const avatarIn = {
  hidden: { opacity: 0, scale: 0.6, x: -10 },
  show: {
    opacity: 1,
    scale: 1,
    x: 0,
    transition: { type: 'spring', stiffness: 500, damping: 30 }
  }
};

/** Avatar rond de la pile, avec repli propre si l'image ne charge pas. */
function StackedAvatar({ person }: { person: User }): JSX.Element {
  const [failed, setFailed] = useState(false);
  const showImage = hasCustomAvatar(person.photoURL) && !failed;

  return (
    <motion.span
      className='relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full ring-2 ring-main-sidebar-background'
      variants={avatarIn}
    >
      {showImage ? (
        // Média servi tel quel : next/image est inadapté à ces URLs.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className='h-full w-full object-cover'
          src={getAvatarSrc(person.photoURL, person.gender)}
          alt=''
          onError={(): void => setFailed(true)}
        />
      ) : (
        <DefaultAvatar size={32} name={person.username} />
      )}
    </motion.span>
  );
}

/**
 * Carte de découverte : les derniers membres arrivés en avatars empilés,
 * « Suivez » et un accès à la page des utilisateurs.
 */
export function FollowCard(): JSX.Element {
  const { user } = useAuth();
  const { data } = useCollection(
    query(
      usersCollection,
      orderBy('createdAt', 'desc'),
      limit(CANDIDATE_LIMIT)
    ),
    { allowNull: true }
  );

  const others = (data ?? []).filter(({ id }) => id !== user?.id);
  const people = others.slice(0, AVATAR_COUNT);
  const remaining = Math.max(others.length - people.length, 0);

  return (
    <section className='rounded-3xl bg-main-sidebar-background p-4'>
      <motion.div
        animate='show'
        className='flex -space-x-2.5'
        initial='hidden'
        variants={stagger}
      >
        {people.map((person) => (
          <StackedAvatar person={person} key={person.id} />
        ))}
        {remaining > 0 && (
          <motion.span
            aria-label={`${remaining} autres personnes`}
            className='flex h-8 w-8 items-center justify-center rounded-full bg-main-accent text-white ring-2 ring-main-sidebar-background'
            variants={avatarIn}
          >
            <MaterialIcon className='h-3.5 w-3.5' iconName='add' />
          </motion.span>
        )}
      </motion.div>
      <h2 className='mt-2.5 text-base font-bold text-light-primary dark:text-dark-primary'>
        Suivez
      </h2>
      <p className='mt-0.5 text-xs text-light-secondary/80 dark:text-dark-secondary/80'>
        Suivez-les pour voir leurs publications dans votre fil.
      </p>
      <Link href='/people'>
        <a className='mt-3 flex items-center justify-center rounded-full border border-light-line-reply py-2 text-sm font-bold text-main-accent transition hover:border-main-accent hover:bg-main-accent/10 dark:border-dark-line-reply'>
          Voir tous les utilisateurs
        </a>
      </Link>
    </section>
  );
}
