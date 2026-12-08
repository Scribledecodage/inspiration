import Link from 'next/link';
import { motion } from 'framer-motion';
import { useAuth } from '@lib/context/auth-context';
import { BrandName } from '@components/common/brand-name';
import { SiteMark } from '@components/common/site-mark';
import { MobileSidebarLink } from '@components/sidebar/mobile-sidebar-link';
import type { NavLink } from '@components/sidebar/sidebar';

export type MobileNavLink = Omit<NavLink, 'canBeHidden'> & {
  /** Ouvre la fenêtre de connexion au lieu de naviguer (visiteurs). */
  auth?: boolean;
};

/* Sections du menu qui ne sont PAS déjà dans la barre du bas :
   Accueil, Zapping, Messages et Profil restent dans la barre. */
const navLinks: Readonly<MobileNavLink[]> = [
  {
    href: '/notifications',
    linkName: 'Notifications',
    iconName: 'nav_notifications'
  },
  {
    href: '/messages?tab=appels',
    linkName: 'Appels',
    iconName: 'call'
  },
  {
    href: '/feeds',
    linkName: 'Suivre',
    iconName: 'add'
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
  },
  {
    href: '/settings/accessibility',
    linkName: 'Accessibilité',
    iconName: 'accessibility'
  },
  {
    href: '/settings',
    linkName: 'Réglages',
    iconName: 'settings'
  }
];

/* Sans compte, la barre du bas contient déjà Accueil et Apparence. */
const guestLinks: Readonly<MobileNavLink[]> = [
  {
    href: '/home',
    linkName: 'Se connecter',
    iconName: 'user_circle',
    auth: true
  }
];

/* Petite animation intérieure, sans déplacement du contenu de la page. */
const listAnimation = {
  initial: { opacity: 0, y: 5 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.18, ease: 'easeOut', delay: 0.04 }
  }
};

type MobileSidebarModalProps = {
  closeModal: () => void;
};

export function MobileSidebarModal({
  closeModal
}: MobileSidebarModalProps): JSX.Element {
  const { user } = useAuth();

  const visibleLinks = user ? navLinks : guestLinks;

  return (
    <section className='min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4'>
      <div className='flex items-center gap-3'>
        <Link href='/home'>
          <a
            aria-label='Fil d’actualité My Espace'
            className='flex min-w-0 items-center gap-3'
            onClick={closeModal}
          >
            <SiteMark className='h-10 w-10 shrink-0' />
            <BrandName className='font-brand text-xl font-bold tracking-tight text-light-primary dark:text-dark-primary' />
          </a>
        </Link>
      </div>
      <i className='my-3 block h-px bg-light-line-reply dark:bg-dark-line-reply' />
      <motion.nav
        aria-label='Sections'
        className='flex flex-col'
        {...listAnimation}
      >
        {visibleLinks.map((linkData) => (
          <MobileSidebarLink
            {...linkData}
            closeMenu={closeModal}
            key={linkData.href}
          />
        ))}
      </motion.nav>
    </section>
  );
}
