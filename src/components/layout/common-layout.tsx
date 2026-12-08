import { useRequireAuth } from '@lib/hooks/useRequireAuth';
import { Placeholder } from '@components/common/placeholder';
import type { ReactNode } from 'react';

export type LayoutProps = {
  children: ReactNode;
};

export function ProtectedLayout({ children }: LayoutProps): JSX.Element {
  const user = useRequireAuth();

  if (!user) return <Placeholder />;

  return <>{children}</>;
}

/* Pages consultables sans compte (Accueil, Zapping) : elles s'affichent
   immédiatement, même pendant la vérification de la session. Si une
   personne est connectée, l'interface se met à jour dès que la session
   est connue ; sinon, le message d'inscription / connexion reste visible. */
export function GuestAllowedLayout({ children }: LayoutProps): JSX.Element {
  return <>{children}</>;
}

export function HomeLayout({ children }: LayoutProps): JSX.Element {
  return <GuestAllowedLayout>{children}</GuestAllowedLayout>;
}

export function NetblogAILayout({ children }: LayoutProps): JSX.Element {
  return <>{children}</>;
}

export function InspirationAILayout({ children }: LayoutProps): JSX.Element {
  return <>{children}</>;
}

export function UserLayout({ children }: LayoutProps): JSX.Element {
  return <>{children}</>;
}

export function TrendsLayout({ children }: LayoutProps): JSX.Element {
  return <GuestAllowedLayout>{children}</GuestAllowedLayout>;
}

export function PeopleLayout({ children }: LayoutProps): JSX.Element {
  return <GuestAllowedLayout>{children}</GuestAllowedLayout>;
}
