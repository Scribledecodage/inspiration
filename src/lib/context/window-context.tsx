import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';

type WindowSize = {
  width: number;
  height: number;
};

type WindowContext = WindowSize & {
  isMobile: boolean;
  /**
   * Deux volets côte à côte (liste + conversation) : c'est le cas à partir de
   * 768 px, comme la classe `md` de Tailwind. En dessous, la liste occupe
   * toute la largeur.
   */
  isTwoPane: boolean;
};

export const WindowContext = createContext<WindowContext | null>(null);

type WindowContextProviderProps = {
  children: ReactNode;
};

export function WindowContextProvider({
  children
}: WindowContextProviderProps): JSX.Element {
  // Keep the first render identical on the server and client. The real
  // viewport is read after hydration so responsive branches cannot replace
  // the server markup during hydration.
  const [windowSize, setWindowSize] = useState<WindowSize>({
    width: 1200,
    height: 800
  });

  useEffect(() => {
    const handleResize = (): void =>
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight
      });

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const value: WindowContext = {
    ...windowSize,
    isMobile: windowSize.width < 500,
    isTwoPane: windowSize.width >= 768
  };

  return (
    <WindowContext.Provider value={value}>{children}</WindowContext.Provider>
  );
}

export function useWindow(): WindowContext {
  const context = useContext(WindowContext);

  if (!context)
    throw new Error('useWindow must be used within an WindowContextProvider');

  return context;
}
