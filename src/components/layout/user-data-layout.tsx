import { useRouter } from 'next/router';
import { query, where, limit } from 'firebase/firestore';
import { UserContextProvider } from '@lib/context/user-context';
import { useCollection } from '@lib/hooks/useCollection';
import { usersCollection } from '@lib/firebase/collections';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { UserHeader } from '@components/user/user-header';
import type { LayoutProps } from './common-layout';

export function UserDataLayout({ children }: LayoutProps): JSX.Element {
  const {
    query: { id },
    isReady
  } = useRouter();

  /* Pendant la génération statique, `id` n'existe pas encore : une requête
     Firestore avec `undefined` fait échouer le build. */
  const { data, loading } = useCollection(
    id ? query(usersCollection, where('username', '==', id), limit(1)) : (null as never),
    { allowNull: true, disabled: !id }
  );

  const user = data?.[0]
    ? {
        ...data[0],
        /* On garde la photo telle quelle : vide, elle laisse les composants
           afficher l'avatar par défaut (le rond bleu avec l'arobase). */
        photoURL: data[0].photoURL ?? '',
        coverPhotoURL: data[0].coverPhotoURL ?? ''
      }
    : null;

  return (
    <UserContextProvider value={{ user, loading: loading || !isReady }}>
      {!user && !loading && isReady && <SEO title='User not found / My Espace' />}
      <MainContainer>
        <MainHeader useMobileSidebar beforeTitle={<UserHeader />} />
        {children}
      </MainContainer>
    </UserContextProvider>
  );
}
