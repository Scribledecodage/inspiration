import cn from 'clsx';
import type { ReactNode } from 'react';

type MainContainerProps = {
  children: ReactNode;
  className?: string;
};

export function MainContainer({
  children,
  className
}: MainContainerProps): JSX.Element {
  return (
    <main
      className={cn(
        `hover-animation flex min-h-[100dvh] w-full min-w-0 max-w-xl flex-col
         overflow-x-clip border-x-0 border-light-border pb-28 dark:border-dark-border xs:border-x xs:pb-12`,
        className
      )}
    >
      {children}
    </main>
  );
}
