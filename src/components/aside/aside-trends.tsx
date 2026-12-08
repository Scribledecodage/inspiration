import Link from 'next/link';
import cn from 'clsx';
import { motion } from 'framer-motion';
import { formatNumber } from '@lib/date';
import { preventBubbling } from '@lib/utils';
import { useTrends } from '@lib/api/trends';
import { Error } from '@components/ui/error';
import { MaterialIcon } from '@components/ui/material-icon';
import { Button } from '@components/ui/button';
import { ToolTip } from '@components/ui/tooltip';
import { Loading } from '@components/ui/loading';
import { SubscribeCard } from './subscribe-card';
import type { MotionProps } from 'framer-motion';

export const variants: MotionProps = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.8 }
};

/* Tendances de la colonne de droite (accueil). Liste fixe, en français, pour
   donner tout de suite un aperçu de ce qui se discute sur le réseau. */
const homeTrends: readonly string[] = [
  'Programmes des streams d’Halloween',
  'Un policier texan vient en aide à l’ICE',
  'Les évêques catholiques prient pour Trump',
  'Musk reconnaît avoir limité Starlink en Ukraine',
  'Les derniers films vus sur Letterboxd',
  'Le retour à l’heure d’hiver',
  'Les créations de fans de Sonic',
  'Pronostics de la semaine 7 en NFL',
  'La tempête Bloel frappe le Royaume-Uni',
  'Art Spiegelman et l’art généré par IA'
];

type AsideTrendsProps = {
  inTrendsPage?: boolean;
};

export function AsideTrends({ inTrendsPage }: AsideTrendsProps): JSX.Element {
  const { data, loading } = useTrends(1, inTrendsPage ? 100 : 10, {
    refreshInterval: 30000
  });

  const { trends, location } = data ?? {};

  /* Accueil : carte « Abonnez-vous » puis tendances fixes. */
  if (!inTrendsPage)
    return (
      <>
        <SubscribeCard />
        <section className='hover-animation rounded-2xl bg-main-sidebar-background'>
          <div className='flex items-center justify-between px-3.5 pb-0.5 pt-2.5'>
            <h2 className='section-title flex items-center gap-2'>
              <MaterialIcon className='h-4 w-4' iconName='trend_up' />
              Tendances
            </h2>
            <Button
              className='group relative cursor-not-allowed p-1.5 hover:bg-accent-blue/10'
              onClick={preventBubbling()}
            >
              <MaterialIcon
                className='h-4 w-4 text-light-secondary dark:text-dark-secondary'
                iconName='more_horiz'
              />
              <ToolTip tip='Plus' />
            </Button>
          </div>
          <ol className='flex flex-col pb-1.5 pt-0.5'>
            {homeTrends.slice(0, 6).map((label, index) => (
              <li key={label}>
                <Link href={`/search?q=${encodeURIComponent(label)}`}>
                  <a className='hover-animation group flex gap-2 px-3.5 py-1 hover:bg-main-background/40'>
                    <span className='w-3.5 shrink-0 text-[0.75rem] leading-snug text-light-secondary transition-colors group-hover:text-main-accent dark:text-dark-secondary'>
                      {index + 1}.
                    </span>
                    <span className='text-[0.8rem] leading-snug text-light-primary transition-colors group-hover:text-main-accent dark:text-dark-primary'>
                      {label}
                    </span>
                  </a>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      </>
    );

  return (
    <section className={cn(inTrendsPage && 'mt-0.5')}>
      {loading ? (
        <Loading />
      ) : trends ? (
        <motion.div className='inner:px-4 inner:py-3' {...variants}>
          {trends.map(({ name, query, tweet_volume, url }) => (
            <Link href={url} key={query}>
              <a
                className='hover-animation accent-tab hover-card relative 
                           flex cursor-not-allowed flex-col gap-0.5'
                onClick={preventBubbling()}
              >
                <div className='absolute right-2 top-2'>
                  <Button
                    className='hover-animation group relative cursor-not-allowed p-2
                               hover:bg-accent-blue/10 focus-visible:bg-accent-blue/20 
                               focus-visible:!ring-accent-blue/80'
                    onClick={preventBubbling()}
                  >
                    <MaterialIcon
                      className='h-5 w-5 text-light-secondary group-hover:text-accent-blue 
                                 group-focus-visible:text-accent-blue dark:text-dark-secondary'
                      iconName='more_horiz'
                    />
                    <ToolTip tip='Plus' />
                  </Button>
                </div>
                <p className='text-sm text-light-secondary dark:text-dark-secondary'>
                  Tendance{' '}
                  {location === 'Worldwide'
                    ? 'dans le monde entier'
                    : `à ${location as string}`}
                </p>
                <p className='font-bold'>{name}</p>
                <p className='text-sm text-light-secondary dark:text-dark-secondary'>
                  {formatNumber(tweet_volume)} publications
                </p>
              </a>
            </Link>
          ))}
        </motion.div>
      ) : (
        <Error />
      )}
    </section>
  );
}
