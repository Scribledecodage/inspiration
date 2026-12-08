import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';
import { motion, useDragControls } from 'framer-motion';
import { useAuth } from '@lib/context/auth-context';
import { useWindow } from '@lib/context/window-context';
import { useModal } from '@lib/hooks/useModal';
import { Modal } from '@components/modal/modal';
import { Input } from '@components/input/input';
import { BottomNavIcon } from '@components/common/bottom-nav-icon';
import { Button } from '@components/ui/button';
import { SidebarLink } from './sidebar-link';
import { SidebarProfile } from './sidebar-profile';
import { FloatingMenu } from './floating-menu';
import { MaterialIcon } from '@components/ui/material-icon';
import { DefaultAvatar } from '@components/user/default-avatar';
import { MobileSidebar } from './mobile-sidebar';
import { AppearanceModal } from '@components/modal/appearance-modal';
import { AuthModal } from '@components/modal/auth-modal';
import { getAvatarSrc, hasCustomAvatar } from '@lib/media';
import { SiteMark } from '@components/common/site-mark';
import type { IconName } from '@components/ui/material-icon';
import type { PanInfo, Variants } from 'framer-motion';

export type NavLink = {
  href: string;
  linkName: string;
  iconName: IconName;
  iconSrc?: string;
  disabled?: boolean;
  canBeHidden?: boolean;
  /** Ouvre la fenêtre de publication au lieu de naviguer. */
  compose?: boolean;
  /** Ouvre la fenêtre Apparence au lieu de naviguer. */
  appearance?: boolean;
};

const navLinks: Readonly<NavLink[]> = [
  {
    href: '/home',
    linkName: 'Accueil',
    iconName: 'home'
  },
  {
    href: '/decouverte',
    linkName: 'Découverte',
    iconName: 'public'
  },
  {
    href: '/notifications',
    linkName: 'Notifications',
    iconName: 'nav_notifications'
  },
  {
    href: '/messages',
    linkName: 'Messages',
    iconName: 'nav_messages'
  },
  {
    href: '/bookmarks',
    linkName: 'Signets',
    iconName: 'nav_bookmarks'
  },
  {
    href: '/lists',
    linkName: 'Apparence',
    iconName: 'colors',
    appearance: true
  }
];

const settingsLink: NavLink = {
  href: '/settings',
  linkName: 'Plus',
  iconName: 'add_circle'
};

const composeSheetAnimation: Variants = {
  initial: { y: '100%' },
  animate: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', damping: 30, stiffness: 300 }
  },
  exit: { y: '100%', transition: { duration: 0.2 } }
};

export function Sidebar(): JSX.Element {
  const { user } = useAuth();
  const { isMobile, width } = useWindow();
  const { asPath } = useRouter();
  const isMessagesActive = asPath.split(/[?#]/, 1)[0] === '/messages';

  const { open, openModal, closeModal } = useModal();
  const [composeExpanded, setComposeExpanded] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const dragControls = useDragControls();
  const moreMenuRef = useRef<HTMLDivElement>(null);

  /* La sidebar repliée le reste après un rechargement. */
  useEffect(() => {
    if (localStorage.getItem('sidebar-collapsed') === '1')
      setSidebarCollapsed(true);
  }, []);

  const toggleSidebar = (): void => {
    setSidebarCollapsed((collapsed) => {
      localStorage.setItem('sidebar-collapsed', collapsed ? '0' : '1');
      return !collapsed;
    });
  };

  /* Sans compte, seule l'accueil reste : le profil et « Plus » ouvrent la
     fenêtre d'inscription / connexion. */
  const isGuest = !user;
  const openAuth = (mode: 'signIn' | 'signUp' = 'signIn'): void => {
    window.dispatchEvent(new CustomEvent('netblog:auth', { detail: mode }));
  };

  const openComposer = (): void => {
    setComposeExpanded(false);
    openModal();
  };

  /* La zone « Quoi de neuf ? » de l'accueil ouvre la même fenêtre de
     publication que le bouton « Nouveau post ». Le menu mobile peut aussi
     demander la fenêtre Apparence. */
  useEffect(() => {
    const handleComposeRequest = (): void => openComposer();
    const handleAppearanceRequest = (): void => setAppearanceOpen(true);

    window.addEventListener('netblog:compose', handleComposeRequest);
    window.addEventListener('netblog:appearance', handleAppearanceRequest);

    return () => {
      window.removeEventListener('netblog:compose', handleComposeRequest);
      window.removeEventListener('netblog:appearance', handleAppearanceRequest);
    };
  }, []);

  const handleComposeDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ): void => {
    if (composeExpanded && info.offset.y > 70) {
      setComposeExpanded(false);
      return;
    }

    if (info.offset.y > 200 || info.velocity.y > 1000) closeModal();
  };

  const username = user?.username as string;

  return (
    <header
      id='sidebar'
      className='flex w-0 shrink-0 transition-opacity duration-200 xs:w-20 md:w-24
                 lg:max-w-none xl:w-full xl:max-w-[400px] xl:justify-end'
    >
      <Modal
        className='flex items-end justify-center p-0 xs:items-start xs:justify-center xs:p-4'
        modalAnimation={isMobile ? composeSheetAnimation : undefined}
        modalClassName={`fixed inset-x-0 bottom-0 max-h-[90dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-lg border-t border-light-border bg-main-background pb-[env(safe-area-inset-bottom)] shadow-2xl transition-[height,max-height,border-radius] duration-300 ease-out dark:border-dark-border xs:static xs:h-[min(340px,75vh)] xs:max-h-[90vh] xs:rounded-lg xs:border ${
          composeExpanded
            ? 'h-[100dvh] max-h-[100dvh] rounded-none pt-[max(1rem,env(safe-area-inset-top))]'
            : ''
        }`}
        drag='y'
        dragControls={dragControls}
        dragListener={false}
        dragElastic={0.5}
        dragMomentum={true}
        dragSnapToOrigin={false}
        dragConstraints={{ top: 0 }}
        onDrag={(_, info) => {
          // Suppression de l'expansion vers le haut
        }}
        onDragEnd={handleComposeDragEnd}
        open={open}
        closeModal={closeModal}
      >
        <Input modal closeModal={closeModal} />
      </Modal>
      <div
        className={`fixed inset-x-0 bottom-0 z-40 flex w-full flex-col justify-between overflow-hidden rounded-none border-x-0 border-t
                   border-light-border bg-main-background pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_-8px_28px_rgba(15,23,42,0.12)]
                   transition-[width,transform] duration-300 ease-out dark:border-dark-border
                   dark:bg-main-background
                   
                   
                   xs:inset-x-auto xs:top-0 xs:h-full xs:w-20 xs:rounded-none xs:border-0 xs:bg-transparent
                   xs:px-2 xs:py-3 xs:pt-2 xs:shadow-none md:w-24 md:px-4 ${
                     sidebarCollapsed
                       ? 'xl:w-20 xl:overflow-visible xl:px-4'
                       : 'xl:w-72 xl:px-8'
                   }`}
      >
        <section className='flex flex-col justify-center gap-0 xs:items-center xs:gap-2 xl:h-full xl:items-stretch xl:justify-start'>
          <h1 className='hidden w-full justify-center xs:flex xl:hidden'>
            <Link href='/home'>
              <a
                aria-label='Fil d’actualité My Espace'
                className='custom-button main-tab flex items-center justify-center gap-3 p-1 transition
                           focus-visible:bg-accent-blue/10 focus-visible:!ring-accent-blue/80'
              >
                <SiteMark className='h-11 w-11 translate-x-px' />
              </a>
            </Link>
          </h1>
          {/* Bascule de la sidebar (ordinateur) : le logo s'anime au survol et
              laisse place à l'icône « fermer », puis à « ouvrir » une fois
              repliée. */}
          <div
            className={`hidden xl:mb-1 xl:flex ${
              sidebarCollapsed ? 'xl:justify-center' : 'xl:pl-1.5'
            }`}
          >
            <motion.button
              aria-label={
                sidebarCollapsed
                  ? 'Ouvrir la barre latérale'
                  : 'Fermer la barre latérale'
              }
              className='relative flex h-12 w-12 items-center justify-center rounded-full text-light-primary
                         transition-colors hover:bg-light-primary/10 focus-visible:ring-2
                         focus-visible:ring-[#878a8c] dark:text-dark-primary dark:hover:bg-dark-primary/10'
              animate='rest'
              initial='rest'
              onClick={toggleSidebar}
              type='button'
              whileHover='hover'
            >
              <motion.span
                className='flex items-center justify-center'
                transition={{ duration: 0.22, ease: 'easeOut' }}
                variants={{
                  rest: { opacity: 1, rotate: 0, scale: 1 },
                  hover: { opacity: 0, rotate: -90, scale: 0.5 }
                }}
              >
                <SiteMark className='h-11 w-11' />
              </motion.span>
              <motion.span
                className='absolute flex items-center justify-center'
                transition={{ duration: 0.22, ease: 'easeOut' }}
                variants={{
                  rest: { opacity: 0, rotate: 90, scale: 0.5 },
                  hover: { opacity: 1, rotate: 0, scale: 1 }
                }}
              >
                <MaterialIcon
                  className='h-7 w-7 text-main-accent'
                  iconName={sidebarCollapsed ? 'panel_open' : 'panel_close'}
                />
              </motion.span>
            </motion.button>
          </div>
          <nav className='hidden items-center justify-around xs:flex xs:flex-col xs:justify-center xl:flex xl:flex-1 xl:flex-col xl:items-stretch xl:justify-start'>
            {(isGuest
              ? navLinks.filter(
                  ({ href }) =>
                    href === '/home' ||
                    href === '/decouverte' ||
                    href === '/lists'
                )
              : navLinks
            ).map((linkData) => (
              <SidebarLink
                {...linkData}
                compact={sidebarCollapsed}
                onClick={
                  linkData.appearance
                    ? (): void => setAppearanceOpen(true)
                    : linkData.compose
                    ? openComposer
                    : undefined
                }
                key={linkData.href}
              />
            ))}
            {user && (
              <SidebarLink
                compact={sidebarCollapsed}
                href={`/user/${username}`}
                linkName='Profil'
                iconName='user_circle'
              />
            )}
            {user && (
              <div ref={moreMenuRef}>
                <SidebarLink
                  {...settingsLink}
                  compact={sidebarCollapsed}
                  onClick={(): void => setMoreMenuOpen((value) => !value)}
                />
                <FloatingMenu
                  anchorRef={moreMenuRef}
                  open={moreMenuOpen}
                  onClose={(): void => setMoreMenuOpen(false)}
                >
                  <span
                    aria-hidden='true'
                    className='absolute -bottom-1.5 left-8 h-3 w-3 rotate-45 border-b border-r border-light-border bg-main-background dark:border-dark-border'
                  />
                  {isGuest ? (
                    <>
                      <button
                        className='flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold text-light-primary transition-colors hover:bg-main-search-background/60 dark:text-dark-primary dark:hover:bg-dark-primary/10'
                        onClick={(): void => {
                          setMoreMenuOpen(false);
                          setAppearanceOpen(true);
                        }}
                        role='menuitem'
                        type='button'
                      >
                        <MaterialIcon className='h-5 w-5' iconName='colors' />
                        Apparence
                      </button>
                      <button
                        className='flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold text-light-primary transition-colors hover:bg-main-search-background/60 dark:text-dark-primary dark:hover:bg-dark-primary/10'
                        onClick={(): void => {
                          setMoreMenuOpen(false);
                          openAuth();
                        }}
                        role='menuitem'
                        type='button'
                      >
                        <MaterialIcon
                          className='h-5 w-5'
                          iconName='user_circle'
                        />
                        S’inscrire ou se connecter
                      </button>
                    </>
                  ) : (
                    <>
                      <Link href='/settings'>
                        <a
                          className='flex w-full items-center rounded-xl px-3 py-2.5 text-[15px] font-semibold text-light-primary transition-colors hover:bg-main-search-background/60 dark:text-dark-primary dark:hover:bg-dark-primary/10'
                          onClick={(): void => setMoreMenuOpen(false)}
                          role='menuitem'
                        >
                          Réglages
                        </a>
                      </Link>
                    </>
                  )}
                </FloatingMenu>
              </div>
            )}
            {user && (
              <button
                aria-label='Publier'
                className='mt-3 flex h-10 w-full items-center justify-center rounded-full bg-main-accent p-0 text-[12px] font-bold text-white transition hover:brightness-90 xl:mt-3 xl:h-12 xl:text-[16px]'
                onClick={openComposer}
                type='button'
              >
                {sidebarCollapsed || width < 1280 ? (
                  <MaterialIcon className='h-5 w-5' iconName='edit_square' />
                ) : (
                  'Publier'
                )}
              </button>
            )}
            {user && (
              <div className='xl:mt-auto'>
                <SidebarProfile compact={sidebarCollapsed} />
              </div>
            )}
          </nav>
          <nav
            aria-label='Navigation principale'
            className={`relative grid touch-manipulation select-none items-stretch justify-items-stretch gap-0.5 px-2 pt-2 xs:hidden ${
              isGuest ? 'grid-cols-3' : 'grid-cols-5'
            }`}
          >
            {(
              [
                { href: '/home', label: 'Accueil', iconName: 'home' },
                {
                  href: '/decouverte',
                  label: 'Découverte',
                  iconName: 'public'
                }
              ] as {
                href: string;
                label: string;
                iconName: string;
                disabled?: boolean;
              }[]
            ).map(({ href, label, iconName, disabled }) => {
              const active = asPath === href;

              const tab = (
                <a
                  aria-current={active ? 'page' : undefined}
                  aria-disabled={disabled ? true : undefined}
                  aria-label={label}
                  className={`accent-tab relative flex h-[58px] w-full min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-1 text-[10px] font-medium leading-none transition-colors max-[359px]:text-[9px] ${
                    disabled
                      ? 'cursor-text select-text opacity-60'
                      : active
                      ? 'font-semibold text-main-accent'
                      : 'text-light-secondary dark:text-dark-secondary'
                  }`}
                >
                  {/* L'onglet actif est simplement coloré, comme dans une
                        barre d'onglets de réseau social : pas de pastille. */}
                  <motion.span
                    aria-hidden='true'
                    animate={{
                      opacity: active ? 1 : 0,
                      scaleX: active ? 1 : 0.32
                    }}
                    className='pointer-events-none absolute inset-0 hidden rounded-2xl'
                    initial={false}
                    transition={{
                      opacity: { duration: 0.12 },
                      scaleX: { type: 'spring', stiffness: 320, damping: 26 }
                    }}
                  />
                  <span className='flex h-8 w-12 items-center justify-center rounded-2xl transition-colors'>
                    <BottomNavIcon active={active}>
                      <MaterialIcon
                        className='h-6 w-6 text-main-accent'
                        iconName={iconName as IconName}
                        solid={active}
                      />
                    </BottomNavIcon>
                  </span>
                </a>
              );

              /* Pas de `<Link>` du tout : le clic ne peut pas naviguer. */
              return disabled ? (
                <div key={href}>{tab}</div>
              ) : (
                <Link href={href} key={href}>
                  {tab}
                </Link>
              );
            })}
            {user && (
              <>
                <button
                  aria-label='Écrire une publication'
                  className='accent-tab relative flex h-[58px] w-full min-w-0 items-center justify-center rounded-2xl px-0.5 text-[10px] font-medium leading-none text-light-secondary transition-colors'
                  onClick={openComposer}
                  type='button'
                >
                  {/* Un léger relief blanc intègre le bouton au bord supérieur de la barre. */}
                  <span className='absolute -top-1 flex h-16 w-16 items-center justify-center rounded-full bg-main-background p-1'>
                    <span className='flex h-full w-full items-center justify-center rounded-full bg-main-accent text-white'>
                      <MaterialIcon
                        className='h-7 w-7'
                        iconName='edit_square'
                      />
                    </span>
                  </span>
                </button>
                <Link href='/messages'>
                  <a
                    aria-current={isMessagesActive ? 'page' : undefined}
                    aria-label='Messages'
                    className={`accent-tab relative flex h-[58px] w-full min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-1 text-[10px] font-medium leading-none transition-colors max-[359px]:text-[9px] ${
                      isMessagesActive
                        ? 'font-semibold text-main-accent'
                        : 'text-light-secondary dark:text-dark-secondary'
                    }`}
                  >
                    <motion.span
                      aria-hidden='true'
                      animate={{ opacity: isMessagesActive ? 1 : 0 }}
                      className='pointer-events-none absolute inset-0 hidden rounded-2xl'
                      initial={false}
                    />
                    <span
                      className={`dark:active:bg-dark-search-background flex h-8 w-12 items-center justify-center rounded-2xl transition-colors active:bg-main-search-background ${
                        isMessagesActive
                          ? 'dark:bg-dark-search-background bg-main-search-background'
                          : ''
                      }`}
                    >
                      <BottomNavIcon active={isMessagesActive}>
                        <MaterialIcon
                          className='h-6 w-6 text-main-accent'
                          iconName='nav_messages'
                          solid={isMessagesActive}
                        />
                      </BottomNavIcon>
                    </span>
                  </a>
                </Link>
              </>
            )}
            {/* Profil : la photo de la personne, ou le rond bleu avec
                l'arobase quand elle n'en a pas encore. Sans compte, il ouvre
                l'inscription / connexion. */}
            {user ? (
              <Link href={`/user/${user.username}`}>
                <a
                  aria-current={
                    user && asPath === `/user/${user.username}`
                      ? 'page'
                      : undefined
                  }
                  aria-label='Profil'
                  className={`accent-tab relative flex h-[58px] w-full min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-1 text-[10px] font-medium leading-none transition-colors max-[359px]:text-[9px] ${
                    user && asPath === `/user/${user.username}`
                      ? 'font-semibold text-main-accent'
                      : 'text-light-secondary dark:text-dark-secondary'
                  }`}
                >
                  <motion.span
                    aria-hidden='true'
                    animate={{
                      opacity:
                        user && asPath === `/user/${user.username}` ? 1 : 0,
                      scaleX:
                        user && asPath === `/user/${user.username}` ? 1 : 0.32
                    }}
                    className='pointer-events-none absolute inset-0 hidden rounded-2xl'
                    initial={false}
                    transition={{
                      opacity: { duration: 0.12 },
                      scaleX: { type: 'spring', stiffness: 320, damping: 26 }
                    }}
                  />
                  <span
                    className={`dark:active:bg-dark-search-background flex h-8 w-12 items-center justify-center rounded-2xl transition-colors active:bg-main-search-background ${
                      asPath === `/user/${user.username}`
                        ? 'dark:bg-dark-search-background bg-main-search-background'
                        : ''
                    }`}
                  >
                    <BottomNavIcon
                      active={Boolean(
                        user && asPath === `/user/${user.username}`
                      )}
                    >
                      {hasCustomAvatar(user?.photoURL) ? (
                        <img
                          alt=''
                          className='h-6 w-6 rounded-full object-cover'
                          height={24}
                          src={getAvatarSrc(user?.photoURL, user?.gender)}
                          width={24}
                        />
                      ) : (
                        <DefaultAvatar size={24} name={user?.username} />
                      )}
                    </BottomNavIcon>
                  </span>
                </a>
              </Link>
            ) : (
              <button
                aria-label='Apparence'
                className='accent-tab relative flex h-[58px] w-full min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-1 text-[10px] font-medium leading-none text-light-secondary transition-colors dark:text-dark-secondary max-[359px]:text-[9px]'
                onClick={(): void => setAppearanceOpen(true)}
                type='button'
              >
                <span className='dark:active:bg-dark-search-background flex h-8 w-12 items-center justify-center rounded-2xl transition-colors active:bg-main-search-background'>
                  <BottomNavIcon active={false}>
                    <MaterialIcon
                      className='h-6 w-6 text-main-accent'
                      iconName='colors'
                    />
                  </BottomNavIcon>
                </span>
              </button>
            )}
          </nav>
        </section>
      </div>
      {/* Un seul menu mobile pour toute l'application : il est monté ici (et
          non dans chaque en-tête) pour qu'un seul panneau puisse s'ouvrir. */}
      <MobileSidebar />
      <AppearanceModal
        open={appearanceOpen}
        closeModal={(): void => setAppearanceOpen(false)}
      />
      <AuthModal />
    </header>
  );
}
