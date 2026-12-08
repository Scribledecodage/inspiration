import { useRouter } from 'next/router';
import Link from 'next/link';
import Image from 'next/image';
import cn from 'clsx';
import { preventBubbling } from '@lib/utils';
import { getAvatarSrc } from '@lib/media';
import { MaterialIcon } from '@components/ui/material-icon';
import { UnreadBadge } from '@components/ui/unread-badge';
import type { NavLink } from './sidebar';

type SidebarLinkProps = NavLink & {
  username?: string;
  avatarSrc?: string;
  gender?: 'homme' | 'femme' | 'autre';
  badge?: number;
  onClick?: () => void;
  /** Rail replié : icône seule, sans libellé. */
  compact?: boolean;
};

export function SidebarLink({
  href,
  username,
  iconName,
  iconSrc,
  linkName,
  disabled,
  canBeHidden,
  avatarSrc,
  gender,
  badge,
  compact,
  onClick
}: SidebarLinkProps): JSX.Element {
  const { asPath } = useRouter();
  /* On ignore les paramètres d'URL et la barre oblique finale : l'onglet
     reste sélectionné même après un `?tab=…` ou un `/home/`. */
  const currentPath = asPath.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
  const isActive = username
    ? currentPath.includes(username)
    : currentPath === href;

  const content = (
    <div
      className={cn(
        `custom-button flex items-center gap-4 self-start p-2 text-lg transition
         duration-200 group-hover:bg-light-primary/10 group-focus-visible:ring-2
         group-focus-visible:ring-[#878a8c] dark:group-hover:bg-dark-primary/10
         dark:group-focus-visible:ring-white xs:p-2 xl:self-stretch ${
           compact ? 'xl:justify-center xl:px-2' : 'xl:justify-start xl:px-4'
         }`,
        isActive &&
          (href === '/home'
            ? 'font-bold text-light-primary dark:text-dark-primary'
            : 'bg-light-search-background dark:bg-dark-search-background font-bold')
      )}
    >
      <span className='relative inline-flex'>
        {avatarSrc !== undefined ? (
          <Image
            className='h-7 w-7 rounded-full object-cover'
            src={getAvatarSrc(avatarSrc, gender)}
            alt=''
            width={24}
            height={24}
            aria-hidden='true'
          />
        ) : iconSrc ? (
          <Image
            className='h-7 w-7 object-contain dark:invert'
            src={iconSrc}
            alt=''
            width={24}
            height={24}
            aria-hidden='true'
          />
        ) : (
          <MaterialIcon
            className='h-7 w-7'
            iconName={iconName}
            solid={isActive}
          />
        )}
        {typeof badge === 'number' && badge > 0 && (
          <UnreadBadge className='-right-1.5 -top-1.5' count={badge} />
        )}
      </span>
      <p className={cn('hidden', !compact && 'xl:block')}>{linkName}</p>
    </div>
  );

  /* Une entrée désactivée n'est pas un lien : aucun clic ne peut naviguer. */
  if (disabled) {
    return (
      <div
        className={cn(
          'group cursor-text select-text py-1 text-left outline-none xl:w-full',
          canBeHidden ? 'hidden xs:flex' : 'flex'
        )}
      >
        {content}
      </div>
    );
  }

  if (onClick) {
    return (
      <button
        className={cn(
          'group py-1 text-left outline-none xl:w-full',
          canBeHidden ? 'hidden xs:flex' : 'flex'
        )}
        onClick={onClick}
        type='button'
      >
        {content}
      </button>
    );
  }

  return (
    <Link href={href}>
      <a
        className={cn(
          'group py-1 outline-none xl:w-full',
          canBeHidden ? 'hidden xs:flex' : 'flex',
          disabled && 'cursor-not-allowed'
        )}
        onClick={disabled ? preventBubbling() : undefined}
      >
        {content}
      </a>
    </Link>
  );
}
