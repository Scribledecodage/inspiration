/* eslint-disable react-hooks/exhaustive-deps */

import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import cn from 'clsx';
import { preventBubbling } from '@lib/utils';
import { Button } from '@components/ui/button';
import { MaterialIcon } from '@components/ui/material-icon';
import { Loading } from '@components/ui/loading';
import { backdrop, modal } from './modal';
import type { VariantLabels } from 'framer-motion';
import type { ImageData } from '@lib/types/file';
import type { IconName } from '@components/ui/material-icon';

type ImageModalProps = {
  tweet?: boolean;
  imageData: ImageData;
  previewCount: number;
  selectedIndex?: number;
  handleNextIndex?: (type: 'prev' | 'next') => () => void;
};

type ArrowButton = ['prev' | 'next', string | null, IconName];

const arrowButtons: Readonly<ArrowButton[]> = [
  ['prev', null, 'arrow_back'],
  ['next', 'order-1', 'arrow_forward']
];

export function ImageModal({
  tweet,
  imageData,
  previewCount,
  selectedIndex,
  handleNextIndex
}: ImageModalProps): JSX.Element {
  const [indexes, setIndexes] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  const { src, alt, type } = imageData;

  const isVideo = type?.includes('video');

  const requireArrows = handleNextIndex && previewCount > 1;

  useEffect(() => {
    if (
      tweet &&
      selectedIndex !== undefined &&
      !indexes.includes(selectedIndex)
    ) {
      setLoading(true);
      setIndexes([...indexes, selectedIndex]);
    }

    const media = isVideo ? document.createElement('video') : new Image();

    const handleLoadingCompleted = (): void => setLoading(false);

    /* Le gestionnaire doit être posé AVANT l'adresse : si l'image est déjà
       en cache — c'est le cas dans l'application de bureau, qui vient de
       l'afficher — l'événement « load » est déclenché immédiatement, et le
       chargement restait bloqué sur la roue qui tourne. */
    if (isVideo) {
      media.onloadeddata = handleLoadingCompleted;
      media.onerror = handleLoadingCompleted;
    } else {
      (media as HTMLImageElement).decoding = 'async';
      (media as HTMLImageElement).fetchPriority = 'high';
      media.onload = handleLoadingCompleted;
      media.onerror = handleLoadingCompleted;
    }

    media.src = src;

    /* L'image peut déjà être prête : « complete » le dit. */
    if (!isVideo && (media as HTMLImageElement).complete)
      handleLoadingCompleted();
    else if (isVideo && (media as HTMLVideoElement).readyState >= 2)
      handleLoadingCompleted();
  }, [...(tweet && previewCount > 1 ? [src] : [])]);

  useEffect(() => {
    if (!requireArrows) return;

    const handleKeyDown = ({ key }: KeyboardEvent): void => {
      const callback =
        key === 'ArrowLeft'
          ? handleNextIndex('prev')
          : key === 'ArrowRight'
          ? handleNextIndex('next')
          : null;

      if (callback) callback();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleNextIndex]);

  return (
    <>
      {requireArrows &&
        arrowButtons.map(([name, className, iconName]) => (
          <Button
            className={cn(
              `absolute z-10 hover:bg-light-primary/10 active:bg-light-primary/20
               dark:hover:bg-dark-primary/10 dark:active:bg-dark-primary/20`,
              name === 'prev' ? 'left-2' : 'right-2',
              className
            )}
            onClick={preventBubbling(handleNextIndex(name))}
            key={name}
          >
            <MaterialIcon iconName={iconName} />
          </Button>
        ))}
      <AnimatePresence mode='wait'>
        {loading ? (
          <motion.div
            className='mx-auto'
            {...backdrop}
            exit={tweet ? (backdrop.exit as VariantLabels) : undefined}
            transition={{ duration: 0.15 }}
          >
            <Loading iconClassName='w-20 h-20' />
          </motion.div>
        ) : (
          <motion.div
            className='relative mx-auto max-h-[50dvh] max-w-[85vw] xs:max-h-[55dvh] xs:max-w-[65vw]'
            {...modal}
            key={src}
          >
            {isVideo ? (
              <div className='group relative flex max-h-[50dvh] max-w-[85vw] overflow-hidden rounded-2xl xs:max-h-[55dvh] xs:max-w-[65vw]'>
                <video
                  className={cn(
                    'block max-h-[50dvh] max-w-[85vw] rounded-2xl object-contain xs:max-h-[55dvh] xs:max-w-[65vw]',
                    loading ? 'hidden' : 'block'
                  )}
                  src={src}
                  autoPlay
                  controls
                  playsInline
                  onClick={preventBubbling()}
                >
                  <source srcSet={src} type='video/*' />
                </video>
              </div>
            ) : (
              <picture className='group relative flex max-h-[50dvh] max-w-[85vw] overflow-hidden rounded-2xl xs:max-h-[55dvh] xs:max-w-[65vw]'>
                <source srcSet={src} type='image/*' />
                <img
                  className='block max-h-[50dvh] max-w-[85vw] rounded-2xl object-contain xs:max-h-[55dvh] xs:max-w-[65vw]'
                  src={src}
                  alt={alt}
                  onClick={preventBubbling()}
                />
              </picture>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
