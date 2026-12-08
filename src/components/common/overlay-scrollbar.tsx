import { useEffect, useRef } from 'react';

/* Même délai que ScrollbarVisibility : la barre s'efface après un court
   moment sans défilement. */
const IDLE_DELAY = 900;

/* En dessous, la poignée resterait trop petite pour être attrapée. */
const MIN_THUMB_HEIGHT = 40;

/* Barre de défilement de la page, animée. La barre native continue de faire
   défiler et réserve sa largeur, mais sa poignée est masquée : celle-ci est
   dessinée par-dessus et peut apparaître / disparaître en fondu. */
export function OverlayScrollbar(): JSX.Element {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    const root = document.documentElement;

    if (!track || !thumb) return;

    const scroller = (): Element =>
      document.scrollingElement ?? document.documentElement;

    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    let visible = false;
    let pointerNearEdge = false;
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
        if (!dragging && !pointerNearEdge) setVisible(false);
      }, IDLE_DELAY);
    };

    const show = (): void => {
      setVisible(true);
      scheduleHide();
    };

    const update = (): void => {
      const element = scroller();
      const trackHeight = track.clientHeight;

      /* La barre native occupe une gouttière hors de la zone de contenu :
         `position: fixed` s'aligne sur cette zone, pas sur le bord visible.
         On décale donc l'overlay de la largeur exacte de la gouttière pour
         qu'il colle au bord droit de la fenêtre. */
      const scrollbarWidth = window.innerWidth - root.clientWidth;

      track.style.right = `${-scrollbarWidth}px`;
      if (scrollbarWidth > 0) track.style.width = `${scrollbarWidth}px`;
      else track.style.removeProperty('width');

      if (
        element.scrollHeight <= element.clientHeight + 1 ||
        trackHeight === 0
      ) {
        track.dataset.hidden = 'true';
        if (visible) setVisible(false);
        return;
      }

      track.dataset.hidden = 'false';

      thumbHeight = Math.max(
        (element.clientHeight / element.scrollHeight) * trackHeight,
        MIN_THUMB_HEIGHT
      );

      maxScroll = element.scrollHeight - element.clientHeight;
      maxThumbTop = trackHeight - thumbHeight;

      const top =
        maxScroll > 0 ? (element.scrollTop / maxScroll) * maxThumbTop : 0;

      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translate3d(0, ${top}px, 0)`;
    };

    const onScroll = (): void => {
      update();
      show();
    };

    /* La piste est invisible et non interactive au repos : écouter la souris
       sur la fenêtre permet de la faire réapparaître en approchant du bord. */
    const onPointerMove = (event: PointerEvent): void => {
      if (event.pointerType !== 'mouse') return;

      const nearEdge = event.clientX >= window.innerWidth - 24;
      if (nearEdge) {
        pointerNearEdge = true;
        if (hideTimer) clearTimeout(hideTimer);
        setVisible(true);
      } else if (pointerNearEdge) {
        pointerNearEdge = false;
        scheduleHide();
      }
    };

    const onResize = (): void => update();

    /* Glisser la poignée : on suit le pointeur et on déplace la page. */
    const onThumbPointerDown = (event: PointerEvent): void => {
      if (event.button !== 0 || maxThumbTop <= 0) return;

      event.preventDefault();
      dragging = true;
      dragStartY = event.clientY;
      dragStartScroll = scroller().scrollTop;
      thumb.setPointerCapture(event.pointerId);
      track.dataset.dragging = 'true';
      show();
    };

    const onThumbPointerMove = (event: PointerEvent): void => {
      if (!dragging || maxThumbTop <= 0) return;

      const delta = event.clientY - dragStartY;
      scroller().scrollTop =
        dragStartScroll + (delta / maxThumbTop) * maxScroll;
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

      scroller().scrollTop = (top / maxThumbTop) * maxScroll;
    };

    /* La poignée native est masquée seulement si l'animation est bien là :
       sans JavaScript, la barre du navigateur reste visible. */
    root.classList.add('overlay-scrollbar-active');
    update();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    track.addEventListener('pointerdown', onTrackPointerDown);
    thumb.addEventListener('pointerdown', onThumbPointerDown);
    thumb.addEventListener('pointermove', onThumbPointerMove);
    thumb.addEventListener('pointerup', endDrag);
    thumb.addEventListener('pointercancel', endDrag);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(onResize)
        : null;

    resizeObserver?.observe(document.body);

    return () => {
      if (hideTimer) clearTimeout(hideTimer);

      root.classList.remove('overlay-scrollbar-active');
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      track.removeEventListener('pointerdown', onTrackPointerDown);
      thumb.removeEventListener('pointerdown', onThumbPointerDown);
      thumb.removeEventListener('pointermove', onThumbPointerMove);
      thumb.removeEventListener('pointerup', endDrag);
      thumb.removeEventListener('pointercancel', endDrag);
      resizeObserver?.disconnect();
    };
  }, []);

  return (
    <div
      ref={trackRef}
      aria-hidden='true'
      className='overlay-scrollbar'
      data-hidden='true'
      data-visible='false'
    >
      <div ref={thumbRef} className='overlay-scrollbar-thumb' />
    </div>
  );
}
