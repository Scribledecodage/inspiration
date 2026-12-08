import { SEO } from '@components/common/seo';
import { ExplorerGlobe } from '@components/explorer/explorer-globe';
import { MainContainer } from '@components/home/main-container';
import { MainLayout } from '@components/layout/main-layout';
import { HomeLayout } from '@components/layout/common-layout';
import type { ReactElement, ReactNode } from 'react';

export default function Decouverte(): JSX.Element {
  return (
    <MainContainer className='!max-w-none !border-x-0 !pb-0'>
      <SEO title='Découverte / My Espace' />
      <section className='relative h-[100dvh] w-full overflow-hidden'>
        <ExplorerGlobe />
      </section>
    </MainContainer>
  );
}

Decouverte.getLayout = (page: ReactElement): ReactNode => (
  <MainLayout>
    <HomeLayout>{page}</HomeLayout>
  </MainLayout>
);
