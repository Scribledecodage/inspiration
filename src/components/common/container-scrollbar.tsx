import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

/* Même délai que la barre de la page : elle s'efface après un court moment
   sans défilement. */
const IDLE_DELAY = 900;

/* En dessous, la poignée resterait trop petite pour être attrapée. */
const MIN_THUMB_HEIGHT = 40;

type ContainerScrollbarProps = {
  /** Conteneur défilable à équiper ; son parent doit être en position relative. */
  targetRef: RefObject<HTMLElement>;
};

/** Barre de défilement animée d'un conteneur (fenêtre, grille…) : elle
 *  apparaît au défilement, grossit au survol et s'efface quand on s'arrête,
 *  exactement comme celle de la page. La barre native du conteneur doit être
 *  masquée (`.hide-native-scrollbar`). */
export function ContainerScrollbar({
  targetRef
}: ContainerScrollbarProps): JSX.Element {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = targetRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;

    if (!target || !track || !thumb) return;

    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    let visible = false;
    let dragging = false;
    let dragStartY = 0;
    let dragStartScroll = 0;
    let thumbHeight = 0;
    let maxThumbTop = 0;
    let maxScroll = 0;

    const setVisible = (next: boolean): void => {
      if (visible === next) return;
      visible = next;
      track.dataset.visible = String(next);
    };

    const scheduleHide = (): void => {
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        if (!dragging) setVisible(false);
      }, IDLE_DELAY);
    };

    const update = (): void => {
      const trackHeight = track.clientHeight;

      if (target.scrollHeight <= target.clientHeight + 1 || trackHeight === 0) {
        track.dataset.hidden = 'true';
        if (visible) setVisible(false);
        return;
      }

      track.dataset.hidden = 'false';

      thumbHeight = Math.max(
        (target.clientHeight / target.scrollHeight) * trackHeight,
        MIN_THUMB_HEIGHT
      );
      maxScroll = target.scrollHeight - target.clientHeight;
      maxThumbTop = trackHeight - thumbHeight;

      const top =
        maxScroll > 0 ? (target.scrollTop / maxScroll) * maxThumbTop : 0;

      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translate3d(0, ${top}px, 0)`;
    };

    const onScroll = (): void => {
      update();
      setVisible(true);
      scheduleHide();
    };

    const onThumbPointerDown = (event: PointerEvent): void => {
      if (event.button !== 0 || maxThumbTop <= 0) return;

      event.preventDefault();
      dragging = true;
      dragStartY = event.clientY;
      dragStartScroll = target.scrollTop;
      thumb.setPointerCapture(event.pointerId);
      track.dataset.dragging = 'true';
      setVisible(true);
      scheduleHide();
    };

    const onThumbPointerMove = (event: PointerEvent): void => {
      if (!dragging || maxThumbTop <= 0) return;

      const delta = event.clientY - dragStartY;
      target.scrollTop = dragStartScroll + (delta / maxThumbTop) * maxScroll;
    };

    const endDrag = (event: PointerEvent): void => {
      if (!dragging) return;

      dragging = false;
      track.dataset.dragging = 'false';

      if (thumb.hasPointerCapture(event.pointerId))
        thumb.releasePointerCapture(event.pointerId);

      scheduleHide();
    };

    /* Un clic sur la piste amène la poignée sous le pointeur. */
    const onTrackPointerDown = (event: PointerEvent): void => {
      if (event.target === thumb || maxThumbTop <= 0) return;

      const rect = track.getBoundingClientRect();
      const top = Math.min(
        Math.max(event.clientY - rect.top - thumbHeight / 2, 0),
        maxThumbTop
      );

      target.scrollTop = (top / maxThumbTop) * maxScroll;
    };

    update();

    target.addEventListener('scroll', onScroll, { passive: true });
    track.addEventListener('pointerdown', onTrackPointerDown);
    thumb.addEventListener('pointerdown', onThumbPointerDown);
    thumb.addEventListener('pointermove', onThumbPointerMove);
    thumb.addEventListener('pointerup', endDrag);
    thumb.addEventListener('pointercancel', endDrag);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => update())
        : null;

    resizeObserver?.observe(target);

    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      target.removeEventListener('scroll', onScroll);
      track.removeEventListener('pointerdown', onTrackPointerDown);
      thumb.removeEventListener('pointerdown', onThumbPointerDown);
      thumb.removeEventListener('pointermove', onThumbPointerMove);
      thumb.removeEventListener('pointerup', endDrag);
      thumb.removeEventListener('pointercancel', endDrag);
      resizeObserver?.disconnect();
    };
  }, [targetRef]);

  return (
    <div
      ref={trackRef}
      aria-hidden='true'
      className='overlay-scrollbar overlay-scrollbar--inline'
      data-hidden='true'
      data-visible='false'
    >
      <div ref={thumbRef} className='overlay-scrollbar-thumb' />
    </div>
  );
}
