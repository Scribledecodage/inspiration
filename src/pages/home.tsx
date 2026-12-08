import { AnimatePresence } from 'framer-motion';
import { where, orderBy } from 'firebase/firestore';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useAuth } from '@lib/context/auth-context';
import { useWindow } from '@lib/context/window-context';
import { useInfiniteScroll } from '@lib/hooks/useInfiniteScroll';
import { tweetsCollection } from '@lib/firebase/collections';
import { HomeLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { ComposerZone } from '@components/common/composer-zone';
import { Tweet } from '@components/tweet/tweet';
import { Loading } from '@components/ui/loading';
import { Error } from '@components/ui/error';
import { MaterialIcon } from '@components/ui/material-icon';
import { BrandName } from '@components/common/brand-name';
import { MobileMenuButton } from '@components/common/mobile-menu-button';
import type { ReactElement, ReactNode } from 'react';

export default function Home(): JSX.Element {
  const { isMobile } = useWindow();
  const { user } = useAuth();

  /* Sans compte : message d'accueil à la place de la zone de publication. */
  const openAuth = (mode: 'signIn' | 'signUp'): void => {
    window.dispatchEvent(new CustomEvent('netblog:auth', { detail: mode }));
  };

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

  /* La position de défilement n'est plus touchée ici : le navigateur recale
     déjà la vue tout seul quand une publication arrive au-dessus de la
     zone visible (« scroll anchoring »). Notre propre calcul s'ajoutait à
     celui du navigateur, et la page sautait deux fois — d'où l'impression
     qu'elle descendait toute seule. */

  /* Le fil ne doit jamais sauter en haut pendant qu'une page se charge : si
     la hauteur se réduit une fraction de seconde, le navigateur recale le
     défilement à zéro. On mémorise la position et on la remet aussitôt. */
  const scrollYRef = useRef(0);
  const previousCountRef = useRef(0);

  useEffect(() => {
    const saveScroll = (): void => {
      scrollYRef.current = window.scrollY;
    };

    window.addEventListener('scroll', saveScroll, { passive: true });
    return () => window.removeEventListener('scroll', saveScroll);
  }, []);

  useLayoutEffect(() => {
    const count = data?.length ?? 0;
    const saved = scrollYRef.current;

    if (
      count > previousCountRef.current &&
      saved > 200 &&
      window.scrollY < saved - 200
    ) {
      window.scrollTo(0, saved);
      scrollYRef.current = saved;
    }

    previousCountRef.current = count;
  }, [data]);

  return (
    <MainContainer>
      <SEO
        title='Fil d’actualité / My Espace'
        description='Découvrez les publications, les tendances et les personnes à suivre sur My Espace.'
        image='/og-netblog.png'
      />
      {isMobile && (
        <header className='feed-divider glass-header sticky top-0 z-20 border-b transition-colors'>
          <div className='flex min-h-[var(--header-height)] items-center gap-2 px-4 xs:hidden'>
            <MobileMenuButton className='-ml-2 xs:hidden' />
            <BrandName className='font-brand text-xl font-bold tracking-tight text-light-primary dark:text-dark-primary' />
          </div>
        </header>
      )}
      {user ? (
        <div className='hidden xs:block'>
          <ComposerZone />
        </div>
      ) : (
        <div className='feed-divider border-b px-4 py-4'>
          <p className='font-bold text-light-primary dark:text-dark-primary'>
            Bienvenue sur My Espace
          </p>
          <p className='mt-1 text-sm text-light-secondary dark:text-dark-secondary'>
            Inscrivez-vous ou connectez-vous pour publier, aimer et discuter.
          </p>
          <div className='mt-3 flex flex-wrap gap-2'>
            <button
              className='rounded-full bg-main-accent px-4 py-2 text-sm font-bold text-white transition hover:brightness-90'
              onClick={(): void => openAuth('signUp')}
              type='button'
            >
              S’inscrire
            </button>
            <button
              className='rounded-full border border-light-line-reply px-4 py-2 text-sm font-bold text-main-accent transition hover:bg-main-accent/10 dark:border-dark-line-reply'
              onClick={(): void => openAuth('signIn')}
              type='button'
            >
              Se connecter
            </button>
          </div>
        </div>
      )}
      <section className='mt-0.5 xs:mt-0'>
        {/* Chargement simple : un rond qui tourne à la place du squelette. */}
        {!data ? (
          loading ? (
            <Loading className='mt-4' />
          ) : (
            <Error message='Une erreur s’est produite' />
          )
        ) : (
          <>
            <AnimatePresence initial={false}>
              {data?.map((tweet) => (
                <Tweet {...tweet} key={tweet.id} />
              ))}
            </AnimatePresence>
            {data?.length === 0 ? (
              <div className='flex flex-col items-center gap-3 px-8 pb-16 pt-24 text-center'>
                <MaterialIcon
                  className='h-16 w-16 text-light-secondary dark:text-dark-secondary'
                  iconName='public'
                />
                <p className='text-xl font-bold text-light-primary dark:text-dark-primary'>
                  Aucune publication pour le moment
                </p>
                <p className='max-w-xs text-sm text-light-secondary dark:text-dark-secondary'>
                  Les nouvelles publications apparaîtront ici dès leur envoi.
                </p>
              </div>
            ) : (
              <LoadMore />
            )}
          </>
        )}
      </section>
    </MainContainer>
  );
}

Home.getLayout = (page: ReactElement): ReactNode => (
  <MainLayout>
    <HomeLayout>{page}</HomeLayout>
  </MainLayout>
);
