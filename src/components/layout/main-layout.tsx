import { useRouter } from 'next/router';
import { SWRConfig } from 'swr';
import { Toaster } from 'react-hot-toast';
import { fetchJSON } from '@lib/fetch';
import { WindowContextProvider } from '@lib/context/window-context';
import { Sidebar } from '@components/sidebar/sidebar';
import { SwipeContainer } from '@components/home/swipe-container';
import { FollowCard } from '@components/aside/follow-card';
import { MaterialIcon } from '@components/ui/material-icon';
import type { DefaultToastOptions } from 'react-hot-toast';
import type { LayoutProps } from './common-layout';

const toastOptions: DefaultToastOptions = {
  className: 'app-toast',
  style: {
    borderRadius: '16px',
    backgroundColor: 'rgb(var(--main-background))',
    boxShadow: '0 12px 32px rgb(15 23 42 / 0.16)'
  },
  icon: (
    <span className='app-toast-icon text-main-accent'>
      <MaterialIcon className='h-5 w-5' iconName='info' />
    </span>
  ),
  success: {
    duration: 4000,
    icon: (
      <span className='app-toast-icon text-main-accent'>
        <MaterialIcon className='h-5 w-5' iconName='check_circle' />
      </span>
    )
  },
  error: {
    icon: (
      <span className='app-toast-icon text-accent-red'>
        <MaterialIcon className='h-5 w-5' iconName='warning' />
      </span>
    )
  }
};

export function MainLayout({ children }: LayoutProps): JSX.Element {
  const { asPath } = useRouter();
  const currentPath = asPath.split(/[?#]/, 1)[0];
  const showFeedAside = currentPath === '/home' || currentPath === '/people';
  /* La carte de Découverte profite de toute la largeur de l'écran : on lève
     le plafond de 1440 px uniquement pour cette page. */
  const isFullWidth = currentPath === '/decouverte';

  return (
    <div className='flex w-full justify-center gap-0 lg:gap-4'>
      <WindowContextProvider>
        <div
          className={`flex min-h-[100dvh] w-full gap-0 lg:gap-4 ${
            isFullWidth ? 'max-w-none' : 'max-w-[1440px]'
          }`}
        >
          <Sidebar />
          <SWRConfig value={{ fetcher: fetchJSON }}>
            <div className='flex min-w-0 flex-1 justify-center gap-0 overflow-x-clip lg:gap-4'>
              <SwipeContainer>{children}</SwipeContainer>
            </div>
          </SWRConfig>
          {/* Espace symétrique de la barre latérale : le fil reste bien
              centré au milieu de l'écran. Sur l'accueil, il accueille la
              carte de découverte. */}
          {showFeedAside && (
            <div className='hidden shrink-0 xl:block xl:w-[400px]'>
              <div className='sticky top-0 py-3 pl-4'>
                <FollowCard />
              </div>
            </div>
          )}
        </div>
      </WindowContextProvider>
      <Toaster
        position='bottom-right'
        toastOptions={toastOptions}
        containerClassName='mb-20 mr-3 xs:mb-4 xs:mr-4'
      />
    </div>
  );
}
