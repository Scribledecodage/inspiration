import { useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@lib/context/auth-context';
import { getAvatarSrc, hasCustomAvatar } from '@lib/media';
import { DefaultAvatar } from '@components/user/default-avatar';
import { FloatingMenu } from './floating-menu';

/**
 * Ligne de profil en bas de la barre latérale : photo, nom et identifiant.
 * Un clic ouvre le menu du compte (ajouter un compte, se déconnecter).
 */
export function SidebarProfile({
  compact
}: {
  /** Rail replié : avatar seul. */
  compact?: boolean;
}): JSX.Element | null {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  if (!user) return null;

  const handleAddAccount = (): void => {
    setOpen(false);
    toast('La gestion de plusieurs comptes arrive bientôt.', { icon: '👥' });
  };

  const handleLogout = (): void => {
    setOpen(false);
    void signOut();
  };

  return (
    <div className='relative mt-1' ref={containerRef}>
      <FloatingMenu
        anchorRef={containerRef}
        open={open}
        onClose={(): void => setOpen(false)}
      >
        <span
          aria-hidden='true'
          className={`absolute -bottom-1.5 h-3 w-3 rotate-45 border-b border-r border-light-border bg-main-background dark:border-dark-border ${
            compact ? 'left-5' : 'left-7'
          }`}
        />
        <button
          className='flex w-full items-center rounded-xl px-3 py-2.5 text-left text-[15px] font-semibold text-light-primary transition-colors hover:bg-main-search-background/60 dark:text-dark-primary dark:hover:bg-dark-primary/10'
          onClick={handleAddAccount}
          role='menuitem'
          type='button'
        >
          Ajouter un compte existant
        </button>
        <button
          className='flex w-full items-center rounded-xl px-3 py-2.5 text-left text-[15px] font-semibold text-light-primary transition-colors hover:bg-main-search-background/60 dark:text-dark-primary dark:hover:bg-dark-primary/10'
          onClick={handleLogout}
          role='menuitem'
          type='button'
        >
          Se déconnecter @{user.username}
        </button>
      </FloatingMenu>
      <button
        aria-expanded={open}
        aria-haspopup='menu'
        className={`flex w-full items-center gap-3 rounded-full text-left transition-colors hover:bg-light-primary/10 dark:hover:bg-dark-primary/10 ${
          compact ? 'justify-center p-0' : 'p-1.5'
        }`}
        onClick={(): void => setOpen((value) => !value)}
        type='button'
      >
        {hasCustomAvatar(user.photoURL) ? (
          <img
            alt=''
            className='h-11 w-11 shrink-0 rounded-full object-cover'
            height={36}
            src={getAvatarSrc(user.photoURL, user.gender)}
            width={36}
          />
        ) : (
          <DefaultAvatar size={44} name={user.username} />
        )}
        <span className={`hidden min-w-0 flex-1 ${compact ? '' : 'xl:block'}`}>
          <span className='block truncate text-[17px] font-semibold leading-tight text-light-primary dark:text-dark-primary'>
            {user.name}
          </span>
          <span className='block truncate text-[15px] leading-tight text-light-secondary dark:text-dark-secondary'>
            @{user.username}
          </span>
        </span>
      </button>
    </div>
  );
}
