import { useEffect } from 'react';

/* Le favicon de l'onglet est simplement le logo du site, sans recoloration
   ni style ajouté : on garde l'image telle quelle. */
export function AccentFavicon(): null {
  useEffect(() => {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');

    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }

    link.type = 'image/png';
    link.href = '/MyEspace.png';
  }, []);

  return null;
}
