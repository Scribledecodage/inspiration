import { createRoot } from 'react-dom/client';
import './fonts/fonts.css';
import '@styles/globals.scss';
import 'katex/dist/katex.min.css';
import 'react-phone-number-input/style.css';
import { RouterProvider } from './shims/router';
import { resolveParams } from './routes';
import { installSiteBridge } from './site-bridge';
import { installCustomCss } from './preferences';
import App from './app';

/* Les requêtes adressées au serveur du site (images, GIF, tendances) sont
   dirigées vers le site déployé. */
installSiteBridge();

/* Le CSS personnel est posé avant le premier rendu : l'interface garde
   l'apparence choisie, sans clignotement au démarrage. */
installCustomCss();

const container = document.getElementById('root');

if (container)
  createRoot(container).render(
    <RouterProvider resolveParams={resolveParams}>
      <App />
    </RouterProvider>
  );
