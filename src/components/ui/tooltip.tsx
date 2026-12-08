import cn from 'clsx';

type ToolTipProps = {
  tip: string;
  modal?: boolean;
  className?: string;
  groupInner?: boolean;
};

export function ToolTip({
  tip,
  modal,
  className,
  groupInner
}: ToolTipProps): JSX.Element | null {
  if (modal) return null;

  return (
    <div
      role='tooltip'
      className={cn(
        `pointer-events-none invisible absolute left-1/2 top-full z-30 hidden -translate-x-1/2 whitespace-nowrap
         rounded-lg bg-main-background/70 px-2 py-1 text-[11px] font-semibold leading-none text-main-primary/90
         opacity-0 shadow-[0_2px_10px_rgba(0,0,0,0.12)] ring-1 ring-black/5 backdrop-blur-md transition-opacity
         duration-150 dark:ring-white/10 [@media(hover:hover)]:block`,
        groupInner
          ? `group-hover/inner:visible group-hover/inner:opacity-100 group-hover/inner:delay-100
             group-focus-visible/inner:visible group-focus-visible/inner:opacity-100`
          : `group-hover:visible group-hover:opacity-100 group-hover:delay-100 group-focus-visible:visible
             group-focus-visible:opacity-100`,
        className ?? 'translate-y-2'
      )}
    >
      <span>{tip}</span>
    </div>
  );
}
