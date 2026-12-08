export const DEFAULT_AVATAR = '/Avatar homme.png';
export const DEFAULT_BANNER = '/Banniere.png';

type AvatarGender = 'homme' | 'femme' | 'autre' | undefined;

function isLegacyAsset(
  src: string | null | undefined,
  assetName: string
): boolean {
  if (!src) return true;

  const normalized = src.toLowerCase();
  return (
    normalized.includes(assetName) ||
    normalized.includes('firebasestorage.googleapis.com')
  );
}

function getDecodedFileName(src: string): string {
  const fileName = src.split(/[?#]/, 1)[0].split('/').pop() ?? '';
  try {
    return decodeURIComponent(fileName).toLowerCase();
  } catch {
    return fileName.toLowerCase();
  }
}

function isFallbackErrorSrc(src: string | null | undefined): boolean {
  if (!src) return false;

  const assetName = src.split(/[?#]/, 1)[0].split('/').pop()?.toLowerCase();
  return assetName === 'banniere.avif' || assetName === 'banniere.png';
}

/**
 * Indique si la personne a vraiment choisi une photo de profil.
 *
 * Les anciennes versions enregistraient l'avatar par défaut (« Avatar
 * homme.png ») comme s'il s'agissait d'une photo : ces valeurs comptent
 * comme « pas de photo » et laissent donc la place au disque neutre avec
 * son indicateur de présence.
 */
export function hasCustomAvatar(src: string | null | undefined): boolean {
  const value = src?.trim();

  if (!value) return false;
  if (isLegacyAsset(value, 'twitter-avatar')) return false;

  const fileName = getDecodedFileName(value);
  return !(
    /avatar[\s_-]*(homme|femme)\.(png|jpe?g|webp|avif)$/i.test(fileName) ||
    fileName === 'user.jpg'
  );
}

export function getAvatarSrc(
  src: string | null | undefined,
  gender?: AvatarGender
): string {
  const fallback = gender === 'femme' ? '/Avatar femme.png' : DEFAULT_AVATAR;

  if (!src) return fallback;

  const value = src.trim();
  if (!value) return fallback;

  if (isLegacyAsset(value, 'twitter-avatar')) return fallback;

  const fileName = getDecodedFileName(value);

  // Old default placeholder shipped with the clone.
  if (fileName === 'user.jpg') return fallback;

  const isRemote = /^(https?:)?\/\//i.test(value);
  const isLocal =
    value.startsWith('/') ||
    value.startsWith('data:') ||
    value.startsWith('blob:');

  // Anything that is not a real remote/local address (bare file name,
  // "null", "undefined", an expired "blob:" URL, ...) would render a broken
  // image, so fall back to the default avatar instead.
  if (!isRemote && !isLocal) return fallback;

  return value;
}

export function getBannerSrc(src: string | null | undefined): string {
  if (!src || isFallbackErrorSrc(src)) return DEFAULT_BANNER;

  const normalized = src.toLowerCase();
  return normalized.includes('twitter-banner') ||
    normalized.includes('firebasestorage.googleapis.com') ||
    normalized.endsWith('/banniere2.png')
    ? DEFAULT_BANNER
    : src;
}

/**
 * Indique si la personne a vraiment choisi une bannière. Sans bannière, les
 * profils affichent un simple fond gris (aucune image par défaut).
 */
export function hasCustomBanner(src: string | null | undefined): boolean {
  const value = src?.trim();

  if (!value) return false;

  const normalized = value.toLowerCase();
  const fileName = normalized.split(/[?#]/, 1)[0].split('/').pop();

  return !(
    isFallbackErrorSrc(value) ||
    normalized.includes('twitter-banner') ||
    normalized.includes('firebasestorage.googleapis.com') ||
    fileName === 'banniere.png' ||
    fileName === 'banniere.avif' ||
    fileName === 'banniere2.png'
  );
}

export type AvatarImageOption = {
  /* Nom affiché sous la vignette. */
  name: string;
  /* Adresse de l'image : un fichier du site, ou un portrait distant. */
  src: string;
};

/* Photos de profil toutes prêtes : les deux avatars par défaut du site, puis
   quelques portraits dessinés que l'on peut choisir si on veut. */
export const avatarImageOptions: ReadonlyArray<AvatarImageOption> = [
  { name: 'Avatar homme', src: DEFAULT_AVATAR },
  { name: 'Avatar femme', src: '/Avatar femme.png' },
  {
    name: 'Froge',
    src: 'https://img.avatardecoration.com/avatars/froge_8.png'
  },
  {
    name: 'Grimma',
    src: 'https://img.avatardecoration.com/avatars/grimma_1.png'
  },
  {
    name: 'Klayden',
    src: 'https://img.avatardecoration.com/avatars/klayden_1.png'
  },
  {
    name: 'Scena',
    src: 'https://img.avatardecoration.com/avatars/scena_1.png'
  },
  {
    name: 'Megatron',
    src: 'https://img.avatardecoration.com/avatars/megatron_1.png'
  },
  {
    name: 'House',
    src: 'https://img.avatardecoration.com/avatars/house_1.png'
  },
  {
    name: 'Léon',
    src: 'https://img.avatardecoration.com/avatars/leon_2.png'
  }
];
