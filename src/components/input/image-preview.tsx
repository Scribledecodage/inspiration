import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import cn from 'clsx';
import { preventBubbling } from '@lib/utils';
import { NextImage } from '@components/ui/next-image';
import { Button } from '@components/ui/button';
import { MaterialIcon } from '@components/ui/material-icon';
import { ToolTip } from '@components/ui/tooltip';
import { Modal } from '@components/modal/modal';
import { ImageModal } from '@components/modal/image-modal';
import type { MotionProps } from 'framer-motion';
import type { ImagesPreview } from '@lib/types/file';

type ImagePreviewProps = {
  tweet?: boolean;
  viewTweet?: boolean;
  previewCount: number;
  imagesPreview: ImagesPreview;
  removeImage?: (targetId: string) => () => void;
};

const variants: MotionProps = {
  initial: { opacity: 0, scale: 0.5 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.3 }
  },
  exit: { opacity: 0, scale: 0.5 },
  transition: { type: 'spring', duration: 0.5 }
};

/* Dans le fil, la média n'est plus animée : elle grandissait depuis la
   moitié de sa taille (0.5) à chaque publication qui arrivait au
   défilement. Sous les yeux du lecteur, l'image semblait donc sauter, et
   tout ce qui suivait glissait avec elle. */
const tweetVariants: MotionProps = {
  initial: { opacity: 1 },
  animate: { opacity: 1, transition: { duration: 0 } },
  exit: { opacity: 0, transition: { duration: 0.15 } }
};

type PostImageBorderRadius = Record<number, string[]>;

const postImageBorderRadius: Readonly<PostImageBorderRadius> = {
  1: ['rounded-2xl'],
  2: ['rounded-tl-2xl rounded-bl-2xl', 'rounded-tr-2xl rounded-br-2xl'],
  3: ['rounded-tl-2xl rounded-bl-2xl', 'rounded-tr-2xl', 'rounded-br-2xl'],
  4: ['rounded-tl-2xl', 'rounded-tr-2xl', 'rounded-bl-2xl', 'rounded-br-2xl']
};

export function ImagePreview({
  tweet,
  viewTweet,
  previewCount,
  imagesPreview,
  removeImage
}: ImagePreviewProps): JSX.Element {
  const isTweet = tweet ?? viewTweet;

  /* Le média est ouvert dans la visionneuse de l'application : plus aucun
     lien ne part vers un nouvel onglet. L'index retenu permet de passer
     d'une image à l'autre avec les flèches de la visionneuse. */
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const viewerImage = viewerIndex !== null ? imagesPreview[viewerIndex] : null;

  const openViewer = (index: number) => (): void => setViewerIndex(index);

  const handleNextIndex = (type: 'prev' | 'next') => (): void => {
    setViewerIndex((current) => {
      if (current === null) return current;
      const next = type === 'prev' ? current - 1 : current + 1;
      return (next + previewCount) % previewCount;
    });
  };

  /* Une publication qui ne contient qu'une vidéo ne doit pas utiliser la
     grille d'images (hauteur fixe) : le lecteur garde son format d'origine,
     est centré et simplement limité en hauteur — la vidéo n'est donc jamais
     coupée, et la publication reste compacte. */
  const singleVideo =
    previewCount === 1 && Boolean(imagesPreview[0]?.type?.includes('video'));

  /* Un GIF seul est affiché plus petit, sans recadrage, comme une vidéo :
     il garde son format d'origine et la publication reste compacte. */
  const singleGif =
    previewCount === 1 &&
    Boolean(imagesPreview[0]?.type?.toLowerCase().includes('gif'));

  const singleCompact = singleVideo || singleGif;

  /* Une image seule garde son format d'origine, mais sa taille est
     volontairement contenue : sur ordinateur comme sur mobile, plusieurs
     publications restent visibles à l'écran. */
  const singleImage = previewCount === 1 && !singleCompact;

  const singleImageSize =
    'max-h-[170px] xs:max-h-[190px] md:max-h-[210px]';

  return (
    <>
      <div
        className={cn(
          singleCompact
            ? 'flex justify-center'
            : singleImage
            ? cn(
                'relative mx-auto flex w-fit max-w-[min(100%,420px)] items-start justify-center overflow-hidden rounded-2xl bg-transparent',
                singleImageSize
              )
            : cn(
                'grid grid-cols-2 grid-rows-2 rounded-2xl',
                viewTweet
                  ? 'h-[30vw] max-h-[200px] xs:h-[26vw] md:h-[200px]'
                  : 'h-[26vw] max-h-[180px] xs:h-[22vw] md:h-[170px]',
                isTweet ? 'gap-0.5' : 'gap-2'
              ),
          isTweet && 'mt-2'
        )}
      >
        <AnimatePresence mode='popLayout'>
          {imagesPreview.map(({ id, src, alt, type }, index) => {
            const previewKey = `${id || src}-${index}`;
            const isVideo = type?.toLowerCase().includes('video');
            const isPng =
              type?.toLowerCase().split(';')[0] === 'image/png' ||
              /\.png(?:$|[?#])/i.test(src) ||
              /\.png$/i.test(alt);
            return (
              <motion.div
                key={previewKey}
                className={cn(
                  'group relative transition-shadow',
                  isTweet
                    ? postImageBorderRadius[previewCount][index]
                    : 'rounded-2xl',
                  singleImage
                    ? 'h-auto w-fit max-w-full overflow-hidden rounded-2xl'
                    : {
                        'col-span-2 row-span-2': previewCount === 1,
                        'row-span-2':
                          previewCount === 2 ||
                          (index === 0 && previewCount === 3)
                      }
                )}
                {...(isTweet ? tweetVariants : variants)}
                layout={!isTweet ? true : false}
              >
                {singleVideo ? (
                  <div className='relative overflow-hidden rounded-2xl'>
                    <video
                      className={cn(
                        'block max-h-[30vh] w-auto max-w-full object-contain md:max-h-[190px]',
                        viewTweet ? 'md:max-h-[240px]' : 'md:max-h-[190px]'
                      )}
                      src={src}
                      controls
                      playsInline
                      preload='metadata'
                    />
                  </div>
                ) : singleImage || singleCompact ? (
                  <button
                    type='button'
                    className={cn(
                      'block h-auto w-fit max-w-full overflow-hidden rounded-2xl',
                      !isTweet && 'cursor-pointer'
                    )}
                    onClick={openViewer(index)}
                    aria-label='Afficher l’image en grand'
                  >
                    <img
                      className={cn(
                        'block h-auto w-auto max-w-full rounded-2xl object-contain',
                        singleImage
                          ? singleImageSize
                          : 'max-h-[160px] md:max-h-[180px]'
                      )}
                      src={src}
                      alt={alt}
                    />
                  </button>
                ) : isVideo ? (
                  <video
                    className={cn(
                      'relative h-full w-full object-contain',
                      isTweet
                        ? postImageBorderRadius[previewCount][index]
                        : 'rounded-2xl'
                    )}
                    src={src}
                    controls
                    muted
                    playsInline
                  />
                ) : isTweet ? (
                  <button
                    type='button'
                    className='absolute inset-0 block h-full w-full'
                    onClick={openViewer(index)}
                    aria-label='Afficher l’image en grand'
                  >
                    <NextImage
                      className='h-full w-full'
                      imgClassName={postImageBorderRadius[previewCount][index]}
                      previewCount={previewCount}
                      layout='fill'
                      src={src}
                      alt={alt}
                      useSkeleton={!isPng}
                    />
                  </button>
                ) : (
                  <button
                    type='button'
                    className='absolute inset-0 block h-full w-full overflow-hidden rounded-2xl'
                    onClick={openViewer(index)}
                    aria-label='Afficher l’image en grand'
                  >
                    <NextImage
                      className='absolute inset-0 h-full w-full'
                      imgClassName='rounded-2xl'
                      previewCount={previewCount}
                      layout='fill'
                      src={src}
                      alt={alt}
                    />
                  </button>
                )}
                {removeImage && (
                  <Button
                    className='group absolute top-0 left-0 z-10 translate-x-1 translate-y-1
                             bg-light-primary/75 p-1 backdrop-blur-sm
                             hover:bg-image-preview-hover/75'
                    onClick={preventBubbling(removeImage(id))}
                  >
                    <MaterialIcon
                      className='h-5 w-5 text-white'
                      iconName='close'
                    />
                    <ToolTip className='translate-y-2' tip='Supprimer' />
                  </Button>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      <Modal
        open={viewerIndex !== null}
        closeModal={() => setViewerIndex(null)}
        className='flex items-center justify-center !overflow-hidden p-4'
        modalClassName='!overflow-hidden !rounded-none !border-0 !bg-transparent !p-0 !shadow-none'
      >
        {viewerImage && (
          <ImageModal
            key={viewerImage.src}
            imageData={viewerImage}
            previewCount={previewCount}
            selectedIndex={viewerIndex ?? 0}
            handleNextIndex={
              previewCount > 1 ? handleNextIndex : undefined
            }
          />
        )}
      </Modal>
    </>
  );
}
