import cn from 'clsx';

type BrandNameProps = {
  className?: string;
};

/**
 * Nom de la marque : « My Espace ».
 */
export function BrandName({ className }: BrandNameProps): JSX.Element {
  return <span className={cn('font-sans', className)}>My Espace</span>;
}