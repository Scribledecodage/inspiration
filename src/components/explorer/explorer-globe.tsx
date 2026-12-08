import { useEffect, useRef, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { useAuth } from '@lib/context/auth-context';
import { getAvatarSrc } from '@lib/media';
import { updateUserLocation } from '@lib/firebase/utils';
import { usersCollection } from '@lib/firebase/collections';
import { MaterialIcon } from '@components/ui/material-icon';
import type { Map, Marker } from 'mapbox-gl';
import type { IconName } from '@components/ui/material-icon';
import type { User } from '@lib/types/user';

/* Jeton public Mapbox, fourni par la variable d'environnement pour ne pas
   être commité dans le dépôt. */
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

/* Style Standard : le rendu Mapbox le plus récent et le plus réaliste
   (relief, bâtiments 3D, lumière du jour) sur une planète en globe. */
const MAP_STYLE = 'mapbox://styles/mapbox/standard';

/* Zoom rapproché autorisé pour explorer le 3D, sans aller jusqu'au bâtiment. */
const MAX_ZOOM = 18;

/* Mapbox trace le globe avec un rayon de `worldSize / (2π)` pixels, où
   `worldSize = 512 * 2^zoom`. À faible zoom, la planète est donc plus petite
   que la fenêtre et laisse du vide (surtout à droite). On calcule le zoom
   nécessaire pour que le globe couvre toute la zone, coins compris, à partir
   de la diagonale du conteneur. */
const TILE_SIZE = 512;
const MIN_FILL_ZOOM = 1.6;
const MAX_FILL_ZOOM = 4.5;

/* En dessous, on reste au niveau pays : pas de nom de lieu affiché. */
const PLACE_ZOOM = 5;

type Coordinates = { latitude: number; longitude: number };

type Weather = {
  temperature: number;
  code: number;
  wind: number;
};

type GeocodingResponse = {
  features?: { place_name?: string }[];
};

type WikipediaResponse = {
  query?: {
    pages?: Record<string, { thumbnail?: { source?: string } }>;
  };
};

type WeatherResponse = {
  current?: {
    temperature_2m?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
};

/** Zoom minimal pour que le globe remplisse entièrement le cadre. */
function globeFillZoom(width: number, height: number): number {
  if (width <= 0 || height <= 0) return MIN_FILL_ZOOM;

  const zoom = Math.log2((Math.hypot(width, height) * Math.PI) / TILE_SIZE);

  return Math.min(Math.max(zoom, MIN_FILL_ZOOM), MAX_FILL_ZOOM);
}

function weatherIcon(code: number): IconName {
  if (code === 0) return 'sun';
  if (code <= 2) return 'cloud_sun';
  if (code === 3 || code === 45 || code === 48) return 'cloud';
  if (code >= 51 && code <= 67) return 'cloud_rain';
  if (code >= 71 && code <= 77) return 'cloud_snow';
  if (code >= 80 && code <= 82) return 'cloud_rain';
  if (code >= 85 && code <= 86) return 'cloud_snow';
  if (code >= 95) return 'cloud_storm';
  return 'cloud';
}

function weatherLabel(code: number): string {
  if (code === 0) return 'Ciel dégagé';
  if (code <= 2) return 'Peu nuageux';
  if (code === 3) return 'Nuageux';
  if (code === 45 || code === 48) return 'Brouillard';
  if (code >= 51 && code <= 67) return 'Pluie';
  if (code >= 71 && code <= 77) return 'Neige';
  if (code >= 80 && code <= 82) return 'Averses';
  if (code >= 85 && code <= 86) return 'Averses de neige';
  if (code >= 95) return 'Orage';
  return 'Météo';
}

async function fetchPlaceName(
  latitude: number,
  longitude: number
): Promise<string | null> {
  try {
    const params = new URLSearchParams({
      access_token: MAPBOX_TOKEN,
      language: 'fr',
      types: 'place,locality,region,country',
      limit: '1'
    });
    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${longitude},${latitude}.json?${params.toString()}`
    );

    if (!response.ok) return null;

    const data = (await response.json()) as GeocodingResponse;
    return data.features?.[0]?.place_name ?? null;
  } catch {
    return null;
  }
}

async function fetchPlaceImage(place: string): Promise<string | null> {
  try {
    const params = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrsearch: place,
      gsrlimit: '1',
      prop: 'pageimages',
      pithumbsize: '160',
      format: 'json',
      origin: '*'
    });
    const response = await fetch(
      `https://fr.wikipedia.org/w/api.php?${params.toString()}`
    );

    if (!response.ok) return null;

    const data = (await response.json()) as WikipediaResponse;
    const pages = data.query?.pages;

    if (!pages) return null;

    const first = Object.values(pages)[0];

    return first?.thumbnail?.source ?? null;
  } catch {
    return null;
  }
}

async function fetchWeather(
  latitude: number,
  longitude: number
): Promise<Weather | null> {
  try {
    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: 'temperature_2m,weather_code,wind_speed_10m',
      timezone: 'auto'
    });
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?${params.toString()}`
    );

    if (!response.ok) return null;

    const data = (await response.json()) as WeatherResponse;
    const current = data.current;

    if (!current || typeof current.temperature_2m !== 'number') return null;

    return {
      temperature: current.temperature_2m,
      code: current.weather_code ?? 0,
      wind: current.wind_speed_10m ?? 0
    };
  } catch {
    return null;
  }
}

/**
 * Planète 3D de la section Découverte.
 *
 * Mapbox est chargé uniquement côté client (il dépend de `window`) et
 * nettoyé au démontage pour ne pas laisser d'instance active.
 */
export function ExplorerGlobe(): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const mapboxRef = useRef<typeof import('mapbox-gl').default | null>(null);
  const infoRequestRef = useRef(0);
  const hasFittedRef = useRef(false);
  const fillZoomRef = useRef(MIN_FILL_ZOOM);
  const [ready, setReady] = useState(false);
  const { user } = useAuth();
  const [friends, setFriends] = useState<User[]>([]);
  const [myPosition, setMyPosition] = useState<Coordinates | null>(null);
  const [placeName, setPlaceName] = useState<string | null>(null);
  const [placeImage, setPlaceImage] = useState<string | null>(null);
  const [weather, setWeather] = useState<Weather | null>(null);

  useEffect(() => {
    let map: Map | undefined;
    let resizeObserver: ResizeObserver | undefined;
    let cancelled = false;

    const setup = async (): Promise<void> => {
      const mapboxgl = (await import('mapbox-gl')).default;

      if (cancelled || !containerRef.current) return;

      mapboxgl.accessToken = MAPBOX_TOKEN;
      mapboxRef.current = mapboxgl;

      map = new mapboxgl.Map({
        container: containerRef.current,
        style: MAP_STYLE,
        projection: 'globe',
        center: [2.35, 46.2],
        zoom: 1.6,
        minZoom: 1,
        maxZoom: MAX_ZOOM,
        pitch: 0,
        maxPitch: 75,
        attributionControl: false,
        antialias: true,
        /* On part à plat, mais on peut incliner à la main pour voir le 3D. */
        dragRotate: true,
        touchPitch: true
      });

      map.addControl(
        new mapboxgl.NavigationControl({
          showCompass: true,
          visualizePitch: true
        }),
        'bottom-right'
      );

      mapRef.current = map;

      /* Nom du lieu et météo de la zone survolée, mis à jour quand la carte
         se stabilise. */
      const updateInfo = async (
        latitude: number,
        longitude: number,
        zoom: number
      ): Promise<void> => {
        const requestId = ++infoRequestRef.current;

        if (zoom >= PLACE_ZOOM) {
          const name = await fetchPlaceName(latitude, longitude);

          if (infoRequestRef.current === requestId) setPlaceName(name);

          if (name) {
            const image = await fetchPlaceImage(name);
            if (infoRequestRef.current === requestId) setPlaceImage(image);
          } else if (infoRequestRef.current === requestId) {
            setPlaceImage(null);
          }
        } else if (infoRequestRef.current === requestId) {
          setPlaceName(null);
          setPlaceImage(null);
        }

        const nextWeather = await fetchWeather(latitude, longitude);
        if (infoRequestRef.current === requestId) setWeather(nextWeather);
      };

      map.on('moveend', () => {
        if (!map) return;
        const { lat, lng } = map.getCenter();
        void updateInfo(lat, lng, map.getZoom());
      });

      /* La carte occupe toute la zone restante : on la redimensionne dès que
         son conteneur change de taille (barre latérale repliée, rotation,
         clavier mobile…). */
      const resize = (): void => {
        map?.resize();
      };
      const observer = new ResizeObserver(resize);
      observer.observe(containerRef.current);
      resizeObserver = observer;

      map.on('load', () => {
        if (!map) return;

        map.resize();

        /* Rendu le plus réaliste : lumière du jour et objets 3D. */
        map.setConfigProperty('basemap', 'lightPreset', 'day');
        map.setConfigProperty('basemap', 'show3dObjects', true);

        /* Atmosphère douce autour de la planète. */
        map.setFog({
          color: 'rgb(186, 210, 235)',
          'high-color': 'rgb(36, 92, 223)',
          'horizon-blend': 0.06,
          'space-color': 'rgb(5, 7, 18)',
          'star-intensity': 0.7
        });

        const { lat, lng } = map.getCenter();
        void updateInfo(lat, lng, map.getZoom());
        setReady(true);
      });
    };

    void setup();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      mapRef.current = null;
      map?.remove();
    };
  }, []);

  /* Personnes visibles sur la carte : moi et les comptes que je suis.
     Aucun inconnu. */
  const friendKey = user ? [...user.following].sort().join(',') : '';

  useEffect(() => {
    if (!user) {
      setFriends([]);
      return;
    }

    const ids = Array.from(new Set(user.following));

    if (!ids.length) {
      setFriends([]);
      return;
    }

    let cancelled = false;

    void Promise.all(
      ids.map(async (id) => {
        const snapshot = await getDoc(doc(usersCollection, id));
        return snapshot.exists() ? snapshot.data() : null;
      })
    )
      .then((people) => {
        if (cancelled) return;
        setFriends(people.filter((person): person is User => person !== null));
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [user?.id, friendKey]);

  /* Position demandée une seule fois : elle sert à se placer sur la carte et
     est enregistrée sur le profil pour que les amis la voient aussi. */
  useEffect(() => {
    if (!user || !navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        setMyPosition({ latitude, longitude });
        void updateUserLocation(user.id, latitude, longitude).catch(
          () => undefined
        );
      },
      () => undefined,
      { maximumAge: 60000, timeout: 10000 }
    );
  }, [user?.id]);

  /* Avatars posés sur la carte, uniquement pour les positions connues. */
  useEffect(() => {
    const map = mapRef.current;
    const mapboxgl = mapboxRef.current;

    if (!ready || !map || !mapboxgl) return;

    const markers: Marker[] = [];

    const addAvatar = (
      person: User,
      position: Coordinates,
      isMe: boolean
    ): void => {
      const element = document.createElement('button');
      element.type = 'button';
      element.title = isMe ? 'Moi' : `@${person.username}`;
      element.setAttribute(
        'aria-label',
        isMe ? 'Ma position' : `Position de @${person.username}`
      );
      element.style.cssText = [
        'display:flex',
        'align-items:center',
        'justify-content:center',
        'width:40px',
        'height:40px',
        'padding:0',
        'border-radius:9999px',
        `border:2px solid ${isMe ? 'rgb(var(--main-accent))' : '#fff'}`,
        'overflow:hidden',
        'background:#fff',
        'box-shadow:0 2px 10px rgba(15,23,42,.35)',
        'cursor:pointer'
      ].join(';');

      const image = document.createElement('img');
      image.src = getAvatarSrc(person.photoURL, person.gender);
      image.alt = '';
      image.style.cssText = 'width:100%;height:100%;object-fit:cover';
      element.appendChild(image);

      element.addEventListener('click', () => {
        map.flyTo({
          center: [position.longitude, position.latitude],
          zoom: 13,
          pitch: 45,
          duration: 1100
        });
      });

      markers.push(
        new mapboxgl.Marker({ element, anchor: 'center' })
          .setLngLat([position.longitude, position.latitude])
          .addTo(map)
      );
    };

    if (user && myPosition) addAvatar(user, myPosition, true);

    friends.forEach((friend) => {
      if (
        typeof friend.latitude !== 'number' ||
        typeof friend.longitude !== 'number'
      )
        return;

      addAvatar(
        friend,
        { latitude: friend.latitude, longitude: friend.longitude },
        false
      );
    });

    return () => markers.forEach((marker) => marker.remove());
  }, [ready, friends, myPosition, user]);

  /* Première ouverture : on cadre directement la zone où sont les amis et
     nous, plutôt que de rester sur le globe entier. */
  useEffect(() => {
    const map = mapRef.current;

    if (!ready || !map || hasFittedRef.current) return;

    const points: [number, number][] = [];

    if (myPosition) points.push([myPosition.longitude, myPosition.latitude]);

    friends.forEach((friend) => {
      if (
        typeof friend.latitude === 'number' &&
        typeof friend.longitude === 'number'
      )
        points.push([friend.longitude, friend.latitude]);
    });

    if (!points.length) return;

    /* Petit délai : laisse la position et les amis arriver ensemble. */
    const timeoutId = window.setTimeout(() => {
      if (hasFittedRef.current) return;
      hasFittedRef.current = true;

      if (points.length === 1) {
        map.jumpTo({ center: points[0], zoom: 6 });
        return;
      }

      const longitudes = points.map(([longitude]) => longitude);
      const latitudes = points.map(([, latitude]) => latitude);

      map.fitBounds(
        [
          [Math.min(...longitudes), Math.min(...latitudes)],
          [Math.max(...longitudes), Math.max(...latitudes)]
        ],
        { padding: 90, maxZoom: 7, duration: 800 }
      );
    }, 700);

    return () => window.clearTimeout(timeoutId);
  }, [ready, friends, myPosition]);

  const followed = friends;
  const people = [...(user ? [user] : []), ...followed].slice(0, 4);

  const focusFriend = (friend: User): void => {
    const map = mapRef.current;

    if (
      !map ||
      typeof friend.latitude !== 'number' ||
      typeof friend.longitude !== 'number'
    )
      return;

    map.flyTo({
      center: [friend.longitude, friend.latitude],
      zoom: 13,
      pitch: 45,
      duration: 1100
    });
  };

  return (
    <div
      className='relative h-full w-full overscroll-none'
      data-no-section-swipe
    >
      <div
        aria-label='Carte des utilisateurs'
        className='h-full w-full overflow-hidden bg-main-background'
        ref={containerRef}
        role='application'
      />

      {/* En haut à gauche : avatars, titre, puis nom du lieu en approchant. */}
      <div className='pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-8.5rem)] flex-col items-start gap-2'>
        <div className='flex items-center gap-2 rounded-full bg-main-background px-2 py-1.5 shadow-md'>
          <div className='flex -space-x-2'>
            {people.map((person) => (
              <img
                alt=''
                className='h-6 w-6 rounded-full border-2 border-main-background object-cover'
                key={person.id}
                src={getAvatarSrc(person.photoURL, person.gender)}
              />
            ))}
          </div>
          <span className='pr-2 text-sm font-bold text-light-primary dark:text-dark-primary'>
            Carte My Espace
          </span>
        </div>
        {placeName && (
          <div className='flex max-w-full items-center gap-1.5 rounded-full bg-main-background px-1.5 py-1.5 text-xs font-semibold text-light-primary shadow-md dark:text-dark-primary'>
            {placeImage ? (
              <img
                alt=''
                className='h-5 w-5 shrink-0 rounded-full object-cover'
                src={placeImage}
              />
            ) : (
              <MaterialIcon
                className='h-3.5 w-3.5 shrink-0'
                iconName='location_on'
              />
            )}
            <span className='truncate pr-1.5'>{placeName}</span>
          </div>
        )}
      </div>

      {/* En haut à droite : météo réelle de la zone affichée (Open-Meteo). */}
      {weather && (
        <div className='pointer-events-none absolute right-3 top-3 z-10 flex items-center gap-2 rounded-2xl bg-main-background px-3 py-2 shadow-md'>
          <MaterialIcon
            className='h-6 w-6 text-main-accent'
            iconName={weatherIcon(weather.code)}
          />
          <div className='leading-tight'>
            <p className='text-sm font-bold text-light-primary dark:text-dark-primary'>
              {Math.round(weather.temperature)}°C
            </p>
            <p className='text-[10px] font-medium text-light-secondary dark:text-dark-secondary'>
              {weatherLabel(weather.code)} · {Math.round(weather.wind)} km/h
            </p>
          </div>
        </div>
      )}

      {/* Avatars des personnes suivies, en bas au milieu. */}
      {followed.length > 0 && (
        <div className='pointer-events-none absolute inset-x-0 bottom-20 z-10 flex justify-center px-3 xs:bottom-4'>
          <div className='no-scrollbar pointer-events-auto flex max-w-full items-center gap-2 overflow-x-auto py-1'>
            {followed.map((friend) => (
              <button
                aria-label={`Voir @${friend.username} sur la carte`}
                className='h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-white bg-white shadow-md transition-transform hover:scale-105'
                key={friend.id}
                onClick={(): void => focusFriend(friend)}
                type='button'
              >
                <img
                  alt=''
                  className='h-full w-full object-cover'
                  src={getAvatarSrc(friend.photoURL, friend.gender)}
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
