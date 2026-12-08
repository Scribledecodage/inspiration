import { createPortal } from 'react-dom';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';

type FloatingMenuProps = {
  /** Élément auquel le menu s'accroche (son parent visuel). */
  anchorRef: RefObject<HTMLElement>;
  open: boolean;
  onClose: () => void;
  /** Largeur du menu en pixels. */
  width?: number;
  children: ReactNode;
};

/**
 * Menu flottant rendu directement dans <body> : il échappe aux conteneurs
 * défilants qui le rognaient (barre latérale, feuilles mobiles) et reste
 * entièrement visible, collé à son bouton.
 */
export function FloatingMenu({
  anchorRef,
  open,
  onClose,
  width = 256,
  children
}: FloatingMenuProps): JSX.Element | null {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{
    left: number;
    bottom: number;
  } | null>(null);

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }

    const update = (): void => {
      const rect = anchorRef.current?.getBoundingClientRect();

      if (!rect) return;

      setPosition({
        left: Math.min(Math.max(8, rect.left), window.innerWidth - width - 8),
        bottom: window.innerHeight - rect.top + 8
      });
    };

    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [open, anchorRef, width]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent): void => {
      const target = event.target as Node;

      if (menuRef.current?.contains(target)) return;
      if (anchorRef.current?.contains(target)) return;

      onClose();
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, anchorRef, onClose]);

  if (!open || !position || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className='fixed z-[60] rounded-2xl border border-light-border bg-main-background p-1.5 shadow-[0_4px_16px_rgba(15,23,42,0.12)] dark:border-dark-border dark:shadow-[0_4px_18px_rgba(0,0,0,0.32)]'
      ref={menuRef}
      role='menu'
      style={{ left: position.left, bottom: position.bottom, width }}
    >
      {children}
    </div>,
    document.body
  );
}
