/** Petites préférences locales de l'application de bureau. */

const CUSTOM_CSS_KEY = 'inspiration:custom-css';
const TOOLBAR_KEY = 'inspiration:toolbar-visible';

export function readCustomCss(): string {
  try {
    return localStorage.getItem(CUSTOM_CSS_KEY) ?? '';
  } catch {
    return '';
  }
}

export function writeCustomCss(css: string): void {
  try {
    localStorage.setItem(CUSTOM_CSS_KEY, css);
  } catch {
    /* Le stockage peut être bloqué : le CSS reste appliqué pour la session. */
  }
}

export function applyCustomCss(css: string): void {
  if (typeof document === 'undefined') return;

  let style = document.getElementById(
    'inspiration-custom-css'
  ) as HTMLStyleElement | null;

  if (!style) {
    style = document.createElement('style');
    style.id = 'inspiration-custom-css';
    document.head.appendChild(style);
  }

  style.textContent = css;
}

export function installCustomCss(): void {
  applyCustomCss(readCustomCss());
}

export function readToolbarVisible(): boolean {
  try {
    return localStorage.getItem(TOOLBAR_KEY) !== '0';
  } catch {
    return true;
  }
}

export function writeToolbarVisible(visible: boolean): void {
  try {
    localStorage.setItem(TOOLBAR_KEY, visible ? '1' : '0');
  } catch {
    /* Ignoré : la barre reste dans son état courant. */
  }
}
