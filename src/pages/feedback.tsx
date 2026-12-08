import Link from 'next/link';
import { useRouter } from 'next/router';
import { ContactLink } from '@components/common/contact-link';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { LegalLayout } from '@components/layout/legal-layout';
import type { ReactElement, ReactNode } from 'react';

export default function FeedbackPage(): JSX.Element {
  const { back } = useRouter();

  return (
    <MainContainer>
      <SEO
        title='Commentaires / My Espace'
        description='Proposer une amélioration, signaler un problème ou faire part de votre avis sur My Espace.'
      />
      <MainHeader
        useActionButton
        useMobileSidebar
        title='Commentaires'
        action={back}
      />
      <article className='flex flex-col gap-8 px-4 py-6 text-[15px] leading-7 sm:px-6'>
        <header className='border-b border-light-border pb-6 dark:border-dark-border'>
          <h1 className='text-[1.25rem] leading-tight text-main-accent'>
            Vos commentaires
          </h1>
          <p className='mt-1 text-sm text-light-secondary dark:text-dark-secondary'>
            Une idée, une gêne, un bug : dites-le nous.
          </p>
        </header>

        <section className='flex flex-col gap-3'>
          <h2 className='font-bold text-light-primary dark:text-dark-primary'>
            Proposer une amélioration
          </h2>
          <p className='text-light-secondary dark:text-dark-secondary'>
            Décrivez ce qui vous manque, l’écran concerné et ce que vous
            attendiez. Plus le message est précis, plus la suggestion est facile
            à étudier.
          </p>
        </section>

        <section className='flex flex-col gap-3'>
          <h2 className='font-bold text-light-primary dark:text-dark-primary'>
            Signaler un problème
          </h2>
          <p className='text-light-secondary dark:text-dark-secondary'>
            Pour un contenu qui ne respecte pas les règles, utilisez le menu « …
            » de la publication puis « Signaler » : le signalement arrive
            directement à la modération.
          </p>
          <p className='text-light-secondary dark:text-dark-secondary'>
            Pour un problème technique (affichage, chargement, envoi), indiquez
            l’appareil, le navigateur et ce que vous faisiez au moment du
            problème.
          </p>
        </section>

        <section className='flex flex-col gap-3'>
          <h2 className='font-bold text-light-primary dark:text-dark-primary'>
            Nous écrire
          </h2>
          <p className='text-light-secondary dark:text-dark-secondary'>
            Vous pouvez aussi nous joindre par e-mail :
          </p>
          <ContactLink />
        </section>

        <section className='flex flex-col gap-3 border-t border-light-border pt-6 dark:border-dark-border'>
          <h2 className='font-bold text-light-primary dark:text-dark-primary'>
            Pour aller plus loin
          </h2>
          <p className='text-light-secondary dark:text-dark-secondary'>
            Les gestes du quotidien sont expliqués dans le{' '}
            <Link href='/help'>
              <a className='text-main-accent hover:underline'>centre d’aide</a>
            </Link>
            . Les obstacles d’usage sont détaillés sur la page{' '}
            <Link href='/accessibility'>
              <a className='text-main-accent hover:underline'>accessibilité</a>
            </Link>
            .
          </p>
        </section>
      </article>
    </MainContainer>
  );
}

FeedbackPage.getLayout = (page: ReactElement): ReactNode => (
  <LegalLayout>{page}</LegalLayout>
);
