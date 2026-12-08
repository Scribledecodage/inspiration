import { doc, query, where } from 'firebase/firestore';
import { AnimatePresence } from 'framer-motion';
import { useUser } from '@lib/context/user-context';
import { useCollection } from '@lib/hooks/useCollection';
import { useDocument } from '@lib/hooks/useDocument';
import { tweetsCollection } from '@lib/firebase/collections';
import { mergeData } from '@lib/merge';
import { UserLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { UserDataLayout } from '@components/layout/user-data-layout';
import { UserHomeLayout } from '@components/layout/user-home-layout';
import { StatsEmpty } from '@components/tweet/stats-empty';
import { Loading } from '@components/ui/loading';
import { Tweet } from '@components/tweet/tweet';
import type { ReactElement, ReactNode } from 'react';

export default function UserTweets(): JSX.Element {
  const { user } = useUser();

  const { id, username, pinnedTweet } = user ?? {};

  const { data: pinnedData } = useDocument(
    doc(tweetsCollection, pinnedTweet ?? 'null'),
    {
      disabled: !pinnedTweet,
      allowNull: true,
      includeUser: true
    }
  );

  /* Au prerender, l'utilisateur n'est pas encore connu : une requête avec
     `undefined` fait échouer le build. On ne la construit qu'une fois l'id
     disponible. */
  const { data: ownerTweets, loading: ownerLoading } = useCollection(
    id
      ? query(
          tweetsCollection,
          where('createdBy', '==', id),
          where('parent', '==', null)
        )
      : (null as never),
    { includeUser: true, allowNull: true, disabled: !id }
  );

  const { data: peopleTweets, loading: peopleLoading } = useCollection(
    id
      ? query(
          tweetsCollection,
          where('createdBy', '!=', id),
          where('userRetweets', 'array-contains', id)
        )
      : (null as never),
    { includeUser: true, allowNull: true, disabled: !id }
  );

  const mergedTweets = mergeData(true, ownerTweets, peopleTweets);

  /* La position de défilement n'est pas touchée ici : le navigateur recale
     déjà la vue quand une publication arrive au-dessus de la zone visible. */

  return (
    <section>
      {/* Tant qu'il y a des publications, la liste reste à l'écran : la
          remplacer par un chargement ferait sauter la page. */}
      {!mergedTweets ? (
        ownerLoading || peopleLoading ? (
          <Loading className='mt-4' />
        ) : (
          <StatsEmpty
            title={`@${username as string} n’a encore rien publié`}
            description='Lorsqu’il y en aura, ses publications apparaîtront ici.'
          />
        )
      ) : (
        <AnimatePresence initial={false}>
          {pinnedData && (
            <Tweet pinned {...pinnedData} key={`pinned-${pinnedData.id}`} />
          )}
          {mergedTweets.map((tweet) => (
            <Tweet {...tweet} profile={user} key={tweet.id} />
          ))}
        </AnimatePresence>
      )}
    </section>
  );
}

UserTweets.getLayout = (page: ReactElement): ReactNode => (
  <MainLayout>
    <UserLayout>
      <UserDataLayout>
        <UserHomeLayout>{page}</UserHomeLayout>
      </UserDataLayout>
    </UserLayout>
  </MainLayout>
);
