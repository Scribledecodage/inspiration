import { useEffect } from 'react';
import { useRouter } from 'next/router';
import type { ReactElement, ReactNode } from 'react';

/* La page d'accueil est le site lui-même : plus d'écran d'inscription
   séparé. Sans compte, on arrive sur le fil (Accueil), avec un message qui
   propose de s'inscrire ou de se connecter. */
export default function Index(): JSX.Element {
  const { replace } = useRouter();

  useEffect(() => {
    void replace('/home');
  }, [replace]);

  return (
    <main className='flex min-h-screen items-center justify-center bg-main-background'>
      <span
        aria-label='Chargement'
        className='h-8 w-8 animate-spin rounded-full border-2 border-light-line-reply border-t-main-accent dark:border-dark-line-reply'
        role='status'
      />
    </main>
  );
}

Index.getLayout = (page: ReactElement): ReactNode => page;
