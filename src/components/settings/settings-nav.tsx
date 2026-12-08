import Link from 'next/link';
import { useRouter } from 'next/router';
import cn from 'clsx';
import { toast } from 'react-hot-toast';
import { useAuth } from '@lib/context/auth-context';
import { useModal } from '@lib/hooks/useModal';
import { getAvatarSrc, hasCustomAvatar } from '@lib/media';
import { Modal } from '@components/modal/modal';
import { ActionModal } from '@components/modal/action-modal';
import { MaterialIcon } from '@components/ui/material-icon';
import { DefaultAvatar } from '@components/user/default-avatar';
import type { IconName } from '@components/ui/material-icon';

type SettingsCategory = {
  key: string;
  label: string;
  iconName: IconName;
  href: string;
  matches: string[];
};

type SettingsNavProps = {
  className?: string;
};

/* Les rubriques des paramètres, dans l'ordre de la référence. */
const categories: readonly SettingsCategory[] = [
  {
    key: 'account',
    label: 'Compte',
    iconName: 'person',
    href: '/settings?view=account',
    matches: ['/settings', '/settings/username', '/settings/personalization']
  },
  {
    key: 'privacy',
    label: 'Confidentialité et sécurité',
    iconName: 'lock',
    href: '/settings/privacy',
    matches: ['/settings/privacy']
  },
  {
    key: 'security',
    label: 'Sécurité du compte',
    iconName: 'key',
    href: '/settings/security',
    matches: ['/settings/security']
  },
  {
    key: 'notifications',
    label: 'Notifications',
    iconName: 'notifications',
    href: '/settings/notifications',
    matches: ['/settings/notifications']
  },
  {
    key: 'accessibility',
    label: 'Accessibilité et langues',
    iconName: 'accessibility',
    href: '/settings/accessibility',
    matches: ['/settings/accessibility']
  },
  {
    key: 'app',
    label: "Télécharger l'application",
    iconName: 'download',
    href: '/settings/app',
    matches: ['/settings/app']
  },
  {
    key: 'help',
    label: 'Aide',
    iconName: 'help',
    href: '/settings/help',
    matches: ['/settings/help']
  }
];

export function SettingsNav({ className }: SettingsNavProps): JSX.Element {
  const { user, signOut } = useAuth();
  const { asPath, back, push } = useRouter();
  const {
    open: logOutOpen,
    openModal: logOutOpenModal,
    closeModal: logOutCloseModal
  } = useModal();

  const userLink = `/user/${user?.username ?? ''}`;

  const handleBack = (): void => {
    if (window.history.length > 1) back();
    else void push('/home');
  };

  const handleAddAccount = (): void => {
    toast('La gestion de plusieurs comptes arrive bientôt.', { icon: '👥' });
  };

  return (
    <aside
      className={cn(
        'w-full shrink-0 bg-main-background dark:bg-main-background lg:sticky lg:top-0 lg:h-[100dvh] lg:w-[360px] lg:overflow-y-auto lg:border-r lg:border-light-border lg:dark:border-dark-border',
        className
      )}
    >
      {/* Barre du haut : retour et titre de la page. */}
      <header className='sticky top-0 z-10 flex min-h-[var(--header-height)] items-center gap-2 border-b border-light-border bg-main-background/95 px-2 backdrop-blur dark:border-dark-border dark:bg-main-background/95'>
        <button
          aria-label='Retour'
          className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-light-primary transition-colors hover:bg-main-search-background dark:text-dark-primary dark:hover:bg-dark-primary/10'
          onClick={handleBack}
          type='button'
        >
          <MaterialIcon className='h-5 w-5' iconName='arrow_back' />
        </button>
        <h1 className='section-title-lg'>
          Réglages
        </h1>
      </header>

      {/* Le compte : le rond bleu avec l'arobase, le nom et l'identifiant. */}
      <div className='flex flex-col items-center px-4 pb-5 pt-6'>
        <Link href={userLink}>
          <a
            aria-label={user ? `Profil de ${user.name}` : 'Profil'}
            className='transition-transform active:scale-95'
          >
            {hasCustomAvatar(user?.photoURL) ? (
              <img
                alt=''
                className='h-20 w-20 rounded-full object-cover'
                height={80}
                src={getAvatarSrc(user?.photoURL, user?.gender)}
                width={80}
              />
            ) : (
              <DefaultAvatar size={80} name={user?.username} />
            )}
          </a>
        </Link>
        <p className='mt-3 max-w-full truncate text-[1.4rem] font-bold leading-tight text-light-primary dark:text-dark-primary'>
          {user?.name}
        </p>
        <p className='max-w-full truncate text-[15px] text-light-secondary dark:text-dark-secondary'>
          @{user?.username}
        </p>
      </div>

      {/* Ajouter un compte : même ligne pleine largeur que les rubriques. */}
      <button
        className='flex w-full items-center gap-3 border-y border-light-border px-4 py-3.5 text-left text-[15px] text-light-primary transition-colors hover:bg-main-search-background/60 dark:border-dark-border dark:text-dark-primary dark:hover:bg-dark-primary/10'
        onClick={handleAddAccount}
        type='button'
      >
        <MaterialIcon className='h-5 w-5 shrink-0' iconName='person_add' />
        <span className='flex-1'>Ajouter un autre compte</span>
      </button>

      {/* Les rubriques, séparées par un filet fin. */}
      <nav
        aria-label='Réglage'
        className='flex flex-col divide-y divide-light-border/70 dark:divide-dark-border/70'
      >
        {categories.map((category) => {
          const active = category.matches.includes(asPath.split('?')[0]);

          return (
            <Link href={category.href} key={category.key}>
              <a
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 px-4 py-4 text-[15px] transition-colors',
                  active
                    ? 'bg-main-search-background/60 font-semibold text-light-primary dark:bg-dark-primary/10 dark:text-dark-primary'
                    : 'text-light-primary hover:bg-main-search-background/60 dark:text-dark-primary dark:hover:bg-dark-primary/10'
                )}
              >
                <MaterialIcon
                  className='h-5 w-5 shrink-0'
                  iconName={category.iconName}
                  weight='light'
                />
                <span className='min-w-0 flex-1 truncate'>
                  {category.label}
                </span>
                <MaterialIcon
                  className='h-4 w-4 shrink-0 text-main-accent'
                  iconName='chevron_right'
                />
              </a>
            </Link>
          );
        })}
      </nav>

      {/* Déconnexion, en rouge, séparée du reste. */}
      <div className='mt-2 border-t border-light-border dark:border-dark-border'>
        <button
          className='flex w-full items-center px-4 py-4 text-left text-[15px] text-accent-red transition-colors hover:bg-accent-red/10'
          onClick={logOutOpenModal}
          type='button'
        >
          Déconnexion
        </button>
      </div>

      <Modal
        modalClassName='max-w-xs bg-main-background w-full p-8 rounded-lg'
        open={logOutOpen}
        closeModal={logOutCloseModal}
      >
        <ActionModal
          useIcon
          focusOnMainBtn
          title='Se déconnecter de My Espace ?'
          description='Vous pourrez toujours vous reconnecter à tout moment.'
          mainBtnLabel='Se déconnecter'
          action={signOut}
          closeModal={logOutCloseModal}
        />
      </Modal>
    </aside>
  );
}
