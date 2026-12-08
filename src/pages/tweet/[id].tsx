import { useRef } from 'react';
import { useRouter } from 'next/router';
import { AnimatePresence } from 'framer-motion';
import { doc, query, where, orderBy } from 'firebase/firestore';
import { tweetsCollection } from '@lib/firebase/collections';
import { useCollection } from '@lib/hooks/useCollection';
import { useDocument } from '@lib/hooks/useDocument';
import { isPlural } from '@lib/utils';
import { HomeLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { Tweet } from '@components/tweet/tweet';
import { Loading } from '@components/ui/loading';
import { ViewTweet } from '@components/view/view-tweet';
import { SEO } from '@components/common/seo';
import { Error } from '@components/ui/error';
import { ViewParentTweet } from '@components/view/view-parent-tweet';
import type { ReactElement, ReactNode } from 'react';

export default function TweetId(): JSX.Element {
  const {
    query: { id },
    back
  } = useRouter();

  /* Pendant la génération statique, l'identifiant n'existe pas encore :
     on n'interroge pas Firestore dans ce cas (une référence vide lèverait
     une erreur) et la page affiche simplement « Publication introuvable ». */
  const tweetId = typeof id === 'string' && id ? id : null;
  const documentId = tweetId ?? 'unknown';

  const { data: tweetData, loading: tweetLoading } = useDocument(
    doc(tweetsCollection, documentId),
    { includeUser: true, allowNull: true, disabled: !tweetId }
  );

  const viewTweetRef = useRef<HTMLElement>(null);

  const { data: repliesData, loading: repliesLoading } = useCollection(
    query(
      tweetsCollection,
      where('parent.id', '==', documentId),
      orderBy('createdAt', 'desc')
    ),
    { includeUser: true, allowNull: true, disabled: !tweetId }
  );

  const { text, images } = tweetData ?? {};

  const imagesLength = images?.length ?? 0;
  const parentId = tweetData?.parent?.id;

  const pageTitle = tweetData
    ? `${tweetData.user?.name ?? ''} sur My Espace : « ${text ?? ''}${
        imagesLength > 0
          ? ` (${imagesLength} image${isPlural(imagesLength)})`
          : ''
      } »`
    : null;

  return (
    <MainContainer>
      <MainHeader
        useActionButton
        useMobileSidebar
        title={parentId ? 'Fil de discussion' : 'Publication'}
        action={back}
      />
      <section>
        {tweetLoading ? (
          <Loading className='mt-4' />
        ) : !tweetData ? (
          <>
            <SEO title='Publication introuvable / My Espace' />
            <Error message='Publication introuvable' />
          </>
        ) : (
          <>
            {pageTitle && <SEO title={pageTitle} />}
            {parentId && (
              <ViewParentTweet
                parentId={parentId}
                viewTweetRef={viewTweetRef}
              />
            )}
            <ViewTweet viewTweetRef={viewTweetRef} {...tweetData} />
            {tweetData &&
              (repliesLoading ? (
                <Loading className='mt-4' />
              ) : (
                <AnimatePresence initial={false}>
                  {repliesData?.map((tweet) => (
                    <Tweet {...tweet} key={tweet.id} />
                  ))}
                </AnimatePresence>
              ))}
          </>
        )}
      </section>
    </MainContainer>
  );
}

/* Une publication reste consultable sans compte : on peut lire le fil et
   ses réponses. Les actions qui demandent un compte ouvrent la fenêtre de
   connexion. */
TweetId.getLayout = (page: ReactElement): ReactNode => (
  <MainLayout>
    <HomeLayout>{page}</HomeLayout>
  </MainLayout>
);
