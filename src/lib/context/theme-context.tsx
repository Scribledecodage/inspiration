/* eslint-disable react-hooks/exhaustive-deps */

import { useState, useEffect, useRef, createContext, useContext } from 'react';
import { updateUserTheme, updateUserData } from '@lib/firebase/utils';
import { DEFAULT_FONT, fontStacks, normalizeFont } from '@lib/fonts';
import { useAuth } from './auth-context';
import type { ReactNode, ChangeEvent } from 'react';
import type {
  Theme,
  Accent,
  FontType,
  AvatarShape,
  AvatarFrame
} from '@lib/types/theme';

type ThemeContext = {
  theme: Theme;
  accent: Accent;
  /** Couleur libre (hex) quand accent vaut « custom ». */
  customAccent: string | null;
  /** Les réglages suivent-ils le compte sur tous les appareils ? */
  syncEnabled: boolean;
  /** L'icône du site reprend-elle la couleur d'accent choisie ? */
  brandTint: boolean;
  font: FontType;
  avatarShape: AvatarShape;
  avatarFrame: AvatarFrame;
  changeTheme: ({ target: { value } }: ChangeEvent<HTMLInputElement>) => void;
  changeAccent: ({ target: { value } }: ChangeEvent<HTMLInputElement>) => void;
  setTheme: (theme: Theme) => void;
  setAccent: (accent: Accent) => void;
  setCustomAccent: (color: string | null) => void;
  setSyncEnabled: (enabled: boolean) => void;
  setBrandTint: (enabled: boolean) => void;
  setFont: (font: FontType) => void;
  setAvatarShape: (shape: AvatarShape) => void;
  setAvatarFrame: (frame: AvatarFrame) => void;
};

export const ThemeContext = createContext<ThemeContext | null>(null);

type ThemeContextProviderProps = {
  children: ReactNode;
};

const systemThemeQuery = '(prefers-color-scheme: dark)';

const availableThemes: Theme[] = ['auto', 'light', 'dim', 'dark'];

function normalizeTheme(theme: string | null | undefined): Theme {
  return availableThemes.includes(theme as Theme) ? (theme as Theme) : 'auto';
}

/* Thème réellement peint à l'écran. « Automatique » suit le réglage du
   système : bleu nuit la nuit, interface claire le jour. */
function resolveTheme(theme: Theme): Exclude<Theme, 'auto'> {
  if (theme !== 'auto') return theme;

  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia(systemThemeQuery).matches;

  return prefersDark ? 'dim' : 'light';
}

function setInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'auto';

  /* « Automatique » est le choix par défaut : l'interface suit le réglage
     clair / sombre du système tant que rien n'a été sélectionné. */
  return normalizeTheme(localStorage.getItem('theme'));
}

/* Applique le thème directement sur <html>, sans attendre le prochain rendu
   React. Le clic sur Automatique / Clair / Sombre / Noir absolu est donc
   instantané, même si l'interface contient beaucoup d'éléments à repeindre. */
function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  const resolvedTheme = resolveTheme(theme);
  const targetTheme = resolvedTheme === 'dim' ? 'dark' : resolvedTheme;

  /* `data-theme` pilote les tons de texte et de bordure propres à chaque
     ambiance (voir globals.scss), `color-scheme` adapte les contrôles natifs. */
  root.setAttribute('data-theme', resolvedTheme);
  root.style.colorScheme = targetTheme === 'dark' ? 'dark' : 'light';
  root.classList.toggle('dark', targetTheme === 'dark');
  root.style.setProperty(
    '--main-background',
    `var(--${resolvedTheme}-background)`
  );
  root.style.setProperty(
    '--main-search-background',
    `var(--${resolvedTheme}-search-background)`
  );
  root.style.setProperty(
    '--main-sidebar-background',
    `var(--${resolvedTheme}-sidebar-background)`
  );
  localStorage.setItem('theme', theme);
}

/* « #rrggbb » → triplet « r g b » utilisé par les variables CSS. */
function hexToRgbTriplet(hex: string): string | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;

  const value = parseInt(match[1], 16);
  return `${(value >> 16) & 255} ${(value >> 8) & 255} ${value & 255}`;
}

function applyAccent(accent: Accent, customAccent?: string | null): void {
  if (typeof document === 'undefined') return;

  const custom =
    accent === 'custom' && customAccent ? hexToRgbTriplet(customAccent) : null;

  document.documentElement.style.setProperty(
    '--main-accent',
    custom ?? `var(--accent-${accent === 'custom' ? 'blue' : accent})`
  );
  localStorage.setItem('accent', accent);
}

function applyFont(font: FontType): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  const stack = fontStacks[font];

  root.style.setProperty('--font-main', stack);
  localStorage.setItem('font', font);
}

const availableAccents: Accent[] = [
  'blue',
  'indigo',
  'pink',
  'purple',
  'red',
  'green',
  'orange'
];

function normalizeAccent(accent: string | null | undefined): Accent {
  if (accent === 'custom') return 'custom';
  if (availableAccents.includes(accent as Accent)) return accent as Accent;

  /* Anciennes couleurs retirées : le jaune, l'orange et le cyan manquaient
     de contraste ou se confondaient avec le bleu. On les remplace par les
     teintes les plus proches de la palette actuelle. */
  if (accent === 'yellow' || accent === 'cyan') return 'indigo';
  if (accent === 'orange') return 'red';

  return 'blue';
}

function setInitialAccent(): Accent {
  if (typeof window === 'undefined') return 'blue';
  return normalizeAccent(localStorage.getItem('accent'));
}

function setInitialCustomAccent(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('customAccent') || null;
}

function setInitialSync(): boolean {
  if (typeof window === 'undefined') return true;
  return localStorage.getItem('theme-sync') !== '0';
}

/* L'icône du site suit la couleur d'accent par défaut ; l'interrupteur
   d'Apparence permet de revenir à ses couleurs d'origine. */
function setInitialBrandTint(): boolean {
  if (typeof window === 'undefined') return true;
  return localStorage.getItem('brand-tint') !== '0';
}

function setInitialFont(): FontType {
  if (typeof window === 'undefined') return DEFAULT_FONT;
  return normalizeFont(localStorage.getItem('font'));
}

/* Les photos de profil sont toujours rondes, sans cadre. On ignore donc les
   anciennes préférences enregistrées (forme, décoration) : elles sont
   remplacées par le rond dès l'ouverture de l'application. */
function normalizeAvatarShape(_shape?: AvatarShape | null): AvatarShape {
  return 'circle';
}

function setInitialAvatarShape(): AvatarShape {
  return 'circle';
}

function normalizeAvatarFrame(_frame?: AvatarFrame | null): AvatarFrame {
  return 'none';
}

function setInitialAvatarFrame(): AvatarFrame {
  return 'none';
}

export function ThemeContextProvider({
  children
}: ThemeContextProviderProps): JSX.Element {
  const [theme, setTheme] = useState<Theme>(setInitialTheme);
  const [accent, setAccent] = useState<Accent>(setInitialAccent);
  const [customAccent, setCustomAccentState] = useState<string | null>(
    setInitialCustomAccent
  );
  const [syncEnabled, setSyncEnabledState] = useState<boolean>(setInitialSync);
  const [brandTint, setBrandTintState] = useState<boolean>(setInitialBrandTint);
  const [font, setFont] = useState<FontType>(setInitialFont);
  const [avatarShape, setAvatarShape] = useState<AvatarShape>(
    setInitialAvatarShape
  );
  const [avatarFrame, setAvatarFrame] = useState<AvatarFrame>(
    setInitialAvatarFrame
  );

  const { user } = useAuth();
  const {
    id: userId,
    theme: userTheme,
    accent: userAccent,
    customAccent: userCustomAccent,
    avatarShape: userAvatarShape,
    avatarFrame: userAvatarFrame,
    customFont: userCustomFont,
    themeSync: userThemeSync
  } = user ?? {};

  /* Le thème et la couleur ne sont lus sur le profil qu'une fois par
     connexion : sinon chaque enregistrement déclenche un nouveau
     chargement, et l'ambiance bascule toute seule entre deux valeurs. */
  const loadedThemeUser = useRef<string | null>(null);
  const loadedAccentUser = useRef<string | null>(null);
  const loadedSyncUser = useRef<string | null>(null);
  const previousUserId = useRef<string | null>(user?.id ?? null);

  /* Déconnexion : on quitte l'ambiance du compte et on revient au style de
     base. Les choix du compte ne restent pas collés au visiteur suivant. */
  useEffect(() => {
    const currentUserId = user?.id ?? null;

    if (previousUserId.current && !currentUserId) {
      loadedThemeUser.current = null;
      loadedAccentUser.current = null;
      setAccent('blue');
      setCustomAccentState(null);
    }

    previousUserId.current = currentUserId;
  }, [userId]);

  useEffect(() => {
    if (!user || loadedThemeUser.current === user.id) return;
    loadedThemeUser.current = user.id;
    if (userTheme) setTheme(normalizeTheme(userTheme));
  }, [userId, userTheme]);

  /* Synchronisation en temps réel : quand un autre appareil change le thème,
     la couleur ou la police, le profil arrive ici par l'écoute Firestore et
     l'interface se met à jour sans rechargement. */
  useEffect(() => {
    if (!user || !syncEnabled || !userTheme) return;
    const next = normalizeTheme(userTheme);
    setTheme((current) => (current === next ? current : next));
  }, [userId, userTheme, syncEnabled]);

  useEffect(() => {
    if (!user || loadedAccentUser.current === user.id) return;
    loadedAccentUser.current = user.id;
    if (userAccent) setAccent(normalizeAccent(userAccent));
    if (userCustomAccent) setCustomAccentState(userCustomAccent);
  }, [userId, userAccent, userCustomAccent]);

  useEffect(() => {
    if (!user || !syncEnabled || !userAccent) return;
    const next = normalizeAccent(userAccent);
    setAccent((current) => (current === next ? current : next));
    if (userCustomAccent)
      setCustomAccentState((current) =>
        current === userCustomAccent ? current : userCustomAccent
      );
  }, [userId, userAccent, userCustomAccent, syncEnabled]);

  useEffect(() => {
    if (user && userAvatarShape)
      setAvatarShape(normalizeAvatarShape(userAvatarShape));
  }, [userId, userAvatarShape]);

  useEffect(() => {
    if (user && userAvatarFrame)
      setAvatarFrame(normalizeAvatarFrame(userAvatarFrame));
  }, [userId, userAvatarFrame]);

  /* Remet les anciens profils au rond : une seule écriture, seulement si le
     document contient encore une ancienne forme ou un ancien cadre. */
  useEffect(() => {
    if (!user?.id) return;
    if (userAvatarShape === 'circle' && userAvatarFrame === 'none') return;

    void updateUserData(user.id, {
      avatarShape: 'circle',
      avatarFrame: 'none'
    }).catch(() => undefined);
  }, [userId, userAvatarShape, userAvatarFrame]);

  useEffect(() => {
    if (user && userCustomFont) setFont(normalizeFont(userCustomFont));
  }, [userId, userCustomFont]);

  useEffect(() => {
    if (!user || !syncEnabled || !userCustomFont) return;
    const next = normalizeFont(userCustomFont);
    setFont((current) => (current === next ? current : next));
  }, [userId, userCustomFont, syncEnabled]);

  /* Le choix de synchronisation suit le compte : sur un nouvel appareil, on
     retrouve tout de suite le bon état de l'interrupteur. */
  useEffect(() => {
    if (!user || loadedSyncUser.current === user.id) return;
    loadedSyncUser.current = user.id;
    if (typeof userThemeSync !== 'boolean') return;
    localStorage.setItem('theme-sync', userThemeSync ? '1' : '0');
    setSyncEnabledState(userThemeSync);
  }, [userId, userThemeSync]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  /* En mode « Automatique », on réagit en direct au changement de réglage
     clair / sombre du système. */
  useEffect(() => {
    if (theme !== 'auto') return undefined;

    const media = window.matchMedia(systemThemeQuery);
    const handleChange = (): void => applyTheme('auto');

    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, [theme]);

  useEffect(() => {
    if (
      !user ||
      !syncEnabled ||
      loadedThemeUser.current !== user.id ||
      loadedSyncUser.current !== user.id
    )
      return undefined;

    /* L'interface a déjà changé : on laisse simplement le temps au clic
       suivant avant d'enregistrer sur le profil. */
    const timeoutId = setTimeout(
      () => void updateUserTheme(user.id, { theme }),
      400
    );

    return () => clearTimeout(timeoutId);
  }, [userId, theme, syncEnabled]);

  useEffect(() => {
    applyAccent(accent, customAccent);
  }, [accent, customAccent]);

  useEffect(() => {
    if (
      !user ||
      !syncEnabled ||
      loadedAccentUser.current !== user.id ||
      loadedSyncUser.current !== user.id
    )
      return undefined;

    const timeoutId = setTimeout(
      () => void updateUserTheme(user.id, { accent, customAccent }),
      400
    );

    return () => clearTimeout(timeoutId);
  }, [userId, accent, customAccent, syncEnabled]);

  useEffect(() => {
    applyFont(font);
  }, [font]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-avatar-shape', 'circle');
    root.setAttribute('data-avatar-frame', 'none');
    localStorage.setItem('avatarShape', 'circle');
    localStorage.setItem('avatarFrame', 'none');
  }, []);

  const selectTheme = (newTheme: Theme): void => {
    applyTheme(newTheme);
    setTheme(newTheme);
  };

  const selectAccent = (newAccent: Accent): void => {
    applyAccent(newAccent, customAccent);
    setAccent(newAccent);
  };

  const selectCustomAccent = (color: string | null): void => {
    localStorage.setItem('customAccent', color ?? '');
    setCustomAccentState(color);
    if (color) selectAccent('custom');
  };

  const selectSync = (enabled: boolean): void => {
    localStorage.setItem('theme-sync', enabled ? '1' : '0');
    setSyncEnabledState(enabled);

    if (!user?.id) return;

    /* Activer pousse tout de suite l'apparence actuelle sur le compte ;
       désactiver ne fait que retenir le choix, sans toucher aux réglages. */
    void updateUserTheme(
      user.id,
      enabled
        ? {
            theme,
            accent,
            customAccent,
            customFont: font,
            themeSync: true
          }
        : { themeSync: false }
    ).catch(() => undefined);
  };

  const selectBrandTint = (enabled: boolean): void => {
    localStorage.setItem('brand-tint', enabled ? '1' : '0');
    setBrandTintState(enabled);
  };

  const changeTheme = ({
    target: { value }
  }: ChangeEvent<HTMLInputElement>): void => selectTheme(value as Theme);

  const changeAccent = ({
    target: { value }
  }: ChangeEvent<HTMLInputElement>): void => selectAccent(value as Accent);

  const handleSetFont = (newFont: FontType): void => {
    applyFont(newFont);
    setFont(newFont);

    if (user?.id && syncEnabled)
      void updateUserTheme(user.id, { customFont: newFont }).catch(
        () => undefined
      );
  };

  const value: ThemeContext = {
    theme,
    accent,
    customAccent,
    syncEnabled,
    brandTint,
    font,
    avatarShape,
    avatarFrame,
    changeTheme,
    changeAccent,
    setTheme: selectTheme,
    setAccent: selectAccent,
    setCustomAccent: selectCustomAccent,
    setSyncEnabled: selectSync,
    setBrandTint: selectBrandTint,
    setFont: handleSetFont,
    setAvatarShape,
    setAvatarFrame
  };

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContext {
  const context = useContext(ThemeContext);

  if (!context)
    throw new Error('useTheme must be used within an ThemeContextProvider');

  return context;
}
