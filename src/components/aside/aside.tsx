import { useWindow } from '@lib/context/window-context';
import { FeedLinks } from './feed-links';
import { SearchBar } from './search-bar';
import type { ReactNode } from 'react';

type AsideProps = {
  children: ReactNode;
  inTrendsPage?: boolean;
};

export function Aside({ children }: AsideProps): JSX.Element | null {
  const { width } = useWindow();

  if (width < 1024) return null;

  return (
    <aside className='aside-shell sticky top-0 flex max-h-[100dvh] w-96 flex-col gap-4 overflow-y-auto px-4 py-3'>
      <SearchBar />
      <FeedLinks />
      {children}
    </aside>
  );
}
