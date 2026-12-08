import type { ImagePreview } from './types/file';

const APP_KEY = process.env.NEXT_PUBLIC_KLIPY_APP_KEY ?? '';
const BASE_URL = 'https://api.klipy.com/api/v1';
const DEFAULT_PER_PAGE = 24;

type KlipyMedia = {
  url: string;
  width: number;
  height: number;
  size: number;
};

type KlipyItem = {
  id: number;
  slug: string;
  title?: string;
  content_description?: string;
  file?: Record<string, Record<string, KlipyMedia>>;
};

type KlipyResponse = {
  result?: boolean;
  data?: {
    data?: KlipyItem[];
    has_next?: boolean;
  };
};

export type KlipyGif = ImagePreview & { preview?: string };

/* Les réponses sont gardées en mémoire : revenir sur un thème ou une
   recherche déjà vus est instantané. */
const cache = new Map<string, { gifs: KlipyGif[]; hasMore: boolean }>();

/**
 * Recherche de GIFs KLIPY. L'appel part du navigateur (exigence KLIPY) et les
 * URLs renvoyées sont utilisées telles quelles, jamais ré-hébergées.
 */
export async function fetchKlipyGifs({
  query,
  page,
  perPage = DEFAULT_PER_PAGE
}: {
  query?: string;
  page: number;
  perPage?: number;
}): Promise<{ gifs: KlipyGif[]; hasMore: boolean }> {
  if (!APP_KEY) return { gifs: [], hasMore: false };

  const endpoint = query ? 'search' : 'trending';
  const params = new URLSearchParams({
    page: String(page),
    per_page: String(perPage),
    locale: 'fr'
  });

  if (query) params.set('q', query);

  const url = `${BASE_URL}/${APP_KEY}/gifs/${endpoint}?${params.toString()}`;
  const cached = cache.get(url);

  if (cached) return cached;

  const response = await fetch(url);

  if (!response.ok) throw new Error('KLIPY request failed');

  const payload = (await response.json()) as KlipyResponse;
  const gifs = (payload.data?.data ?? [])
    .map((item): KlipyGif | null => {
      const media =
        item.file?.sm?.gif ?? item.file?.md?.gif ?? item.file?.hd?.gif;

      if (!media?.url) return null;

      return {
        id: item.slug || String(item.id),
        src: media.url,
        alt:
          item.title?.trim() || item.content_description?.trim() || 'GIF KLIPY',
        type: 'image/gif',
        width: media.width,
        height: media.height,
        /* Aperçu WebP animé, bien plus léger que le GIF : c'est lui qui
           s'affiche dans la grille, le GIF complet n'est gardé que pour
           l'insertion. */
        preview: item.file?.sm?.webp?.url ?? item.file?.xs?.webp?.url
      };
    })
    .filter((gif): gif is KlipyGif => !!gif);

  const result = { gifs, hasMore: Boolean(payload.data?.has_next) };

  cache.set(url, result);

  return result;
}
