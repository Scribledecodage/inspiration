import Link from 'next/link';
import { useRouter } from 'next/router';
import cn from 'clsx';
import { MaterialIcon } from '@components/ui/material-icon';
import type { IconName } from '@components/ui/material-icon';

/* Les deux vues de l'accueil, comme la colonne de droite de la référence. */
const links: Readonly<
  { tab: string; href: string; label: string; iconName: IconName }[]
> = [
  {
    tab: 'discover',
    href: '/home',
    label: 'Pour vous',
    iconName: 'public'
  },
  {
    tab: 'following',
    href: '/home?tab=following',
    label: 'Suivis',
    iconName: 'stack'
  }
];

/**
 * Raccourcis « Pour vous / Suivis ».
 *
 * Les onglets de l'accueil sont pilotés par l'adresse (`/home?tab=following`) :
 * cliquer ici ouvre directement la bonne vue, et l'onglet courant reste
 * surligné.
 */
export function FeedLinks(): JSX.Element {
  const { pathname, query } = useRouter();

  const current = pathname === '/home' ? String(query.tab ?? 'discover') : '';

  return (
    <nav className='flex flex-col gap-0.5'>
      {links.map(({ tab, href, label, iconName }) => {
        const active = current === tab;

        return (
          <Link href={href} key={tab}>
            <a
              className={cn(
                'group flex items-center gap-3 rounded-2xl px-2 py-1.5 transition',
                active
                  ? 'bg-main-search-background font-bold text-main-accent'
                  : 'font-medium text-light-primary hover:bg-main-search-background/60 dark:text-dark-primary dark:hover:bg-main-search-background/40'
              )}
            >
              <span
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors',
                  active
                    ? 'bg-main-accent text-white'
                    : 'bg-main-accent/10 text-main-accent group-hover:bg-main-accent group-hover:text-white'
                )}
              >
                <MaterialIcon className='h-6 w-6' iconName={iconName} />
              </span>
              <span className='text-[15px]'>{label}</span>
            </a>
          </Link>
        );
      })}
    </nav>
  );
}
