import { useEffect, useState } from 'react';
import { useAuth } from '@lib/context/auth-context';
import { Modal } from '@components/modal/modal';
import { EmailAuthModal } from '@components/modal/email-auth-modal';

/**
 * Fenêtre d'inscription / connexion, montée une seule fois pour tout le
 * site. Elle s'ouvre via l'évènement `netblog:auth` (bouton « S'inscrire ou
 * se connecter », profil, etc.) et se ferme dès qu'un compte est connecté.
 */
export function AuthModal(): JSX.Element {
  const { user, error, loading, signInWithEmail, signUpWithEmail } = useAuth();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');

  useEffect(() => {
    const handleOpen = (event: Event): void => {
      const requested = (event as CustomEvent<string>).detail;
      setMode(requested === 'signUp' ? 'signUp' : 'signIn');
      setOpen(true);
    };

    window.addEventListener('netblog:auth', handleOpen);
    return () => window.removeEventListener('netblog:auth', handleOpen);
  }, []);

  /* Connexion ou inscription réussie : tout redevient normal. */
  useEffect(() => {
    if (user) setOpen(false);
  }, [user]);

  const closeModal = (): void => setOpen(false);

  return (
    <Modal
      className='flex items-end justify-center p-0 sm:items-center sm:p-4'
      modalClassName='fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-md sm:static'
      open={open}
      closeModal={closeModal}
    >
      <EmailAuthModal
        closeModal={closeModal}
        error={error}
        loading={loading}
        mode={mode}
        onModeChange={setMode}
        signInWithEmail={signInWithEmail}
        signUpWithEmail={signUpWithEmail}
      />
    </Modal>
  );
}
