import { useEffect } from 'react';
import { useModal } from '@lib/hooks/useModal';
import { Modal } from '@components/modal/modal';
import { MobileSidebarModal } from '@components/modal/mobile-sidebar-modal';
import type { Variants } from 'framer-motion';

/* Le panneau se déroule de haut en bas à l'ouverture et se rembobine en
   sens inverse à la fermeture. Le contenu de la page ne bouge pas. */
const variant: Variants = {
  initial: { clipPath: 'inset(0 0 100% 0)' },
  animate: {
    clipPath: 'inset(0 0 0% 0)',
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
  },
  exit: {
    clipPath: 'inset(0 0 100% 0)',
    transition: { duration: 0.24, ease: [0.4, 0, 1, 1] }
  }
};

/** Panneau latéral unique ouvert par le bouton hamburger mobile. */
export function MobileSidebar(): JSX.Element {
  const { open, openModal, closeModal } = useModal();

  useEffect(() => {
    const handleMenuRequest = (): void => openModal();
    window.addEventListener('netblog:menu', handleMenuRequest);
    return () => window.removeEventListener('netblog:menu', handleMenuRequest);
  }, [openModal]);

  /* État utilisé uniquement par l'icône du bouton (hamburger ↔ croix) :
     le contenu de la page, lui, n'est jamais décalé. */
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('mobile-sidebar-open', open);
    return () => root.classList.remove('mobile-sidebar-open');
  }, [open]);

  return (
    <Modal
      className='flex items-stretch justify-start p-0 xs:items-center xs:justify-center xs:p-4'
      backdropClassName='bg-transparent dark:bg-transparent'
      modalAnimation={variant}
      modalClassName='fixed inset-y-0 left-0 flex h-[100dvh] w-[min(88vw,360px)] max-w-[360px] flex-col overflow-hidden rounded-r-2xl border-r border-light-border bg-main-background pt-[env(safe-area-inset-top)] shadow-xl dark:border-dark-border xs:static xs:h-auto xs:max-h-[90vh] xs:w-full xs:max-w-lg xs:rounded-2xl xs:border xs:pt-0'
      open={open}
      closeModal={closeModal}
    >
      <MobileSidebarModal closeModal={closeModal} />
    </Modal>
  );
}
