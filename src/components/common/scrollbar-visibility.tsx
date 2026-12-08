import { useEffect } from 'react';

const IDLE_DELAY = 900;

/** Fade les barres après l'inactivité et les réaffiche au défilement. */
export function ScrollbarVisibility(): null {
  useEffect(() => {
    const root = document.documentElement;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;

    /* Les barres ne s'affichent QUE pendant un vrai défilement : avant, un
       simple passage de la souris près du bord droit (par exemple en fermant
       la fenêtre Apparence) les faisait réapparaître quelques secondes, ce
       qui donnait un flash lumineux le long de la page. */
    const show = (): void => {
      root.classList.remove('scrollbars-idle');
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        root.classList.add('scrollbars-idle');
      }, IDLE_DELAY);
    };

    const handleScroll = (): void => show();

    root.classList.add('scrollbars-idle');
    document.addEventListener('scroll', handleScroll, {
      capture: true,
      passive: true
    });

    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      document.removeEventListener('scroll', handleScroll, true);
      root.classList.remove('scrollbars-idle');
    };
  }, []);

  return null;
}
