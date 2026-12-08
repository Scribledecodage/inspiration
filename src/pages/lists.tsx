import Link from 'next/link';
import {
  PeopleLayout,
  ProtectedLayout
} from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainHeader } from '@components/home/main-header';
import { MainContainer } from '@components/home/main-container';
import { MaterialIcon } from '@components/ui/material-icon';
import { useAuth } from '@lib/context/auth-context';
import type { ReactElement, ReactNode } from 'react';

type ListRowProps = {
  href: string;
  label: string;
  description: string;
  iconName: 'group' | 'person_add';
};

function ListRow({
  href,
  label,
  description,
  iconName
}: ListRowProps): JSX.Element {
  return (
    <Link href={href}>
      <a className='flex items-center gap-3 rounded-xl border border-light-border bg-main-search-background/20 p-3 transition hover:bg-main-search-background/40 dark:border-dark-border'>
        <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-main-accent/10 text-main-accent'>
          <MaterialIcon className='h-6 w-6' iconName={iconName} />
        </span>
        <span className='min-w-0 flex-1'>
          <span className='block truncate font-bold text-light-primary dark:text-dark-primary'>
            {label}
          </span>
          <span className='block truncate text-sm text-light-secondary dark:text-dark-secondary'>
            {description}
          </span>
        </span>
        <MaterialIcon
          className='h-5 w-5 shrink-0 text-light-secondary dark:text-dark-secondary'
          iconName='chevron_right'
        />
      </a>
    </Link>
  );
}

/**
 * « Listes » : les comptes regroupés de l'utilisateur.
 *
 * Les deux listes qui existent déjà — les abonnements et les abonnés —
 * mènent directement à leur page complète.
 */
export default function Lists(): JSX.Element {
  const { user } = useAuth();

  return (
    <MainContainer>
      <SEO title='Listes / My Espace' />
      <MainHeader useMobileSidebar title='Listes' />
      <section className='flex flex-col gap-3 p-4'>
        <p className='text-sm text-light-secondary dark:text-dark-secondary'>
          Vos listes rassemblent des comptes. Choisissez-en une pour la
          parcourir.
        </p>
        {user && (
          <div className='flex flex-col gap-2'>
            <ListRow
              description='Les comptes que vous suivez'
              href={`/user/${user.username}/following`}
              iconName='group'
              label='Abonnements'
            />
            <ListRow
              description='Les comptes qui vous suivent'
              href={`/user/${user.username}/followers`}
              iconName='person_add'
              label='Abonnés'
            />
          </div>
        )}
      </section>
    </MainContainer>
  );
}

Lists.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <PeopleLayout>{page}</PeopleLayout>
    </MainLayout>
  </ProtectedLayout>
);
