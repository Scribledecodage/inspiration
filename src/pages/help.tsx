import { useRouter } from 'next/router';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { LegalLayout } from '@components/layout/legal-layout';
import type { ReactElement, ReactNode } from 'react';

const questions: Readonly<{ title: string; answer: string }[]> = [
  {
    title: 'Comment publier une publication ?',
    answer:
      'Sur l’accueil, cliquez sur la zone « Quoi de neuf ? ». La fenêtre de publication s’ouvre : vous pouvez y écrire un texte long, ajouter des photos, une vidéo, un GIF, un sondage, un lieu ou une date de publication.'
  },
  {
    title: 'Comment suivre quelqu’un ?',
    answer:
      'Ouvrez son profil puis cliquez sur « S’abonner ». Ses publications apparaissent ensuite dans l’onglet « Suivis » de l’accueil.'
  },
  {
    title: 'Où retrouver mes publications enregistrées ?',
    answer:
      'Cliquez sur l’icône d’enregistrement sous une publication : elle est ajoutée à vos Enregistrés.'
  },
  {
    title: 'Comment signaler une publication ?',
    answer:
      'Ouvrez le menu « … » de la publication puis choisissez « Signaler ». Les signalements sont examinés par la modération.'
  },
  {
    title: 'Comment gérer les notifications ?',
    answer:
      'La page Notifications regroupe les mentions, les réponses, les abonnements et les « j’aime ». Les préférences se règlent dans Paramètres → Notifications.'
  },
  {
    title: 'Comment l’application se met-elle à jour ?',
    answer:
      'Les mises à jour sont proposées automatiquement. Vous pouvez les installer tout de suite ou choisir « Plus tard » : dans ce cas, elles seront installées à la fermeture de l’application. La version et son code sont visibles dans la barre d’outils, en bas de la fenêtre.'
  }
];

export default function HelpPage(): JSX.Element {
  const { back } = useRouter();

  return (
    <MainContainer>
      <SEO
        title='Aide / My Espace'
        description='Les réponses aux questions les plus fréquentes sur My Espace : publication, abonnements, enregistrements, notifications et mises à jour.'
      />
      <MainHeader useActionButton useMobileSidebar title='Aide' action={back} />
      <article className='flex flex-col gap-8 px-4 py-6 text-[15px] leading-7 sm:px-6'>
        <header className='border-b border-light-border pb-6 dark:border-dark-border'>
          <h1 className='text-[1.25rem] leading-tight text-main-accent'>
            Centre d’aide
          </h1>
          <p className='mt-1 text-sm text-light-secondary dark:text-dark-secondary'>
            Les gestes courants, expliqués simplement.
          </p>
        </header>
        <section className='flex flex-col gap-5'>
          {questions.map(({ title, answer }) => (
            <div key={title}>
              <h2 className='font-bold text-light-primary dark:text-dark-primary'>
                {title}
              </h2>
              <p className='mt-1 text-light-secondary dark:text-dark-secondary'>
                {answer}
              </p>
            </div>
          ))}
        </section>
      </article>
    </MainContainer>
  );
}

HelpPage.getLayout = (page: ReactElement): ReactNode => (
  <LegalLayout>{page}</LegalLayout>
);
