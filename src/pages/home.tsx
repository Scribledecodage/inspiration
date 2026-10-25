import { AnimatePresence } from 'framer-motion';
import { where, orderBy } from 'firebase/firestore';
import { useMemo, useState } from 'react';
import cn from 'clsx';
import { useAuth } from '@lib/context/auth-context';
import { useWindow } from '@lib/context/window-context';
import { useInfiniteScroll } from '@lib/hooks/useInfiniteScroll';
import { tweetsCollection } from '@lib/firebase/collections';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { Input } from '@components/input/input';
import { Tweet } from '@components/tweet/tweet';
import { Loading } from '@components/ui/loading';
import { Error } from '@components/ui/error';
import { MaterialIcon } from '@components/ui/material-icon';
import { useEffect } from 'react';
import type { IconName } from '@components/ui/material-icon';
import type { ReactElement, ReactNode } from 'react';

type HomeTab = 'discover' | 'following' | 'video';

const homeTabs: Readonly<{ id: HomeTab; label: string; icon: IconName }[]> = [
  { id: 'discover', label: 'Découvertes', icon: 'auto_awesome_mosaic' },
  { id: 'following', label: 'Abonnements', icon: 'group' },
  { id: 'video', label: 'Vidéo', icon: 'play_arrow' }
];

export default function Home(): JSX.Element {
  const { user } = useAuth();
  const { isMobile } = useWindow();
  const [tab, setTab] = useState<HomeTab>('discover');

  useEffect(() => {
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
  }, []);

  const { data, loading, LoadMore } = useInfiniteScroll(
    tweetsCollection,
    [where('parent', '==', null), orderBy('createdAt', 'desc')],
    { includeUser: true, allowNull: true, preserve: true },
    { marginBottom: 50, stepSize: 10 }
  );

  /* Les onglets filtrent les publications déjà chargées : le fil continue de
     se remplir au défilement, sans nouvelle requête. */
  const visibleTweets = useMemo(() => {
    if (!data) return data;

    if (tab === 'following')
      return data.filter((tweet) =>
        (user?.following ?? []).includes(tweet.createdBy)
      );

    if (tab === 'video')
      return data.filter((tweet) =>
        tweet.images?.some((image) => image.type?.includes('video'))
      );

    return data;
  }, [data, tab, user]);

  /* La position de défilement n'est plus touchée ici : le navigateur recale
     déjà la vue tout seul quand une publication arrive au-dessus de la
     zone visible (« scroll anchoring »). Notre propre calcul s'ajoutait à
     celui du navigateur, et la page sautait deux fois — d'où l'impression
     qu'elle descendait toute seule. */

  return (
    <MainContainer>
      <SEO
        title='Accueil / Netblog'
        description='Découvrez les publications, les tendances et les personnes à suivre sur Inspiration.'
        image='/LogoSite.png'
      />
      <header className='glass-header sticky top-0 z-20 border-b border-light-border/60 transition-colors dark:border-dark-border/60'>
        <nav
          aria-label='Fils'
          className='flex min-h-[var(--header-height)] items-stretch'
        >
          {homeTabs.map(({ id, label, icon }) => {
            const active = tab === id;

            return (
              <button
                aria-current={active ? 'page' : undefined}
                className='relative flex flex-1 flex-col items-center justify-center gap-0.5 py-2 transition hover:bg-light-primary/10 dark:hover:bg-dark-primary/10'
                key={id}
                onClick={(): void => setTab(id)}
                type='button'
              >
                <MaterialIcon
                  className='h-5 w-5'
                  iconName={icon}
                  solid={active}
                />
                <span
                  className={cn(
                    'text-[0.95rem] leading-tight',
                    active
                      ? 'font-bold text-light-primary dark:text-dark-primary'
                      : 'text-light-secondary dark:text-dark-secondary'
                  )}
                >
                  {label}
                </span>
                {active && (
                  <span className='absolute bottom-0 h-[3px] w-full rounded-full bg-main-accent' />
                )}
              </button>
            );
          })}
        </nav>
      </header>
      {!isMobile && <Input />}
      <section className='mt-0.5 xs:mt-0'>
        {/* Tant qu'il y a des publications, la liste reste à l'écran : la
            remplacer par un chargement ferait sauter la page (le contenu se
            réduit et le navigateur revient en haut) et les publications
            réapparaîtraient en fondu. */}
        {!data ? (
          loading ? (
            <Loading className='mt-5' />
          ) : (
            <Error message='Une erreur s’est produite' />
          )
        ) : (
          <>
            <AnimatePresence initial={false}>
              {visibleTweets?.map((tweet) => (
                <Tweet {...tweet} key={tweet.id} />
              ))}
            </AnimatePresence>
            {visibleTweets?.length === 0 && tab !== 'discover' && (
              <p className='p-8 text-center text-light-secondary dark:text-dark-secondary'>
                {tab === 'following'
                  ? 'Aucune publication de vos abonnements pour le moment.'
                  : 'Aucune vidéo pour le moment.'}
              </p>
            )}
            <LoadMore />
          </>
        )}
      </section>
    </MainContainer>
  );
}

Home.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>{page}</HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
