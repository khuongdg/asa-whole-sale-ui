import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export function UnitTotals({ values, stacked = false }: { values: string[]; stacked?: boolean }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const tooltipId = useId();
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const extra = values.length - 2;

  useEffect(() => {
    if (!anchor) return;
    const close = () => setAnchor(null);
    const closeOutside = (event: PointerEvent) => {
      if (!trigger.current?.contains(event.target as Node)) close();
    };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    document.addEventListener('pointerdown', closeOutside);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      document.removeEventListener('pointerdown', closeOutside);
    };
  }, [anchor]);

  if (!values.length) return '0';
  const show = () => setAnchor(trigger.current?.getBoundingClientRect() ?? null);

  return (
    <>
      {values.slice(0, 2).map((value, index) => (
        <span key={value} className={stacked ? 'block whitespace-nowrap' : 'inline-block whitespace-nowrap'}>
          {!stacked && index > 0 && ' · '}
          {value}
          {index === 1 && extra > 0 && (
            <button
              ref={trigger}
              type="button"
              aria-label={`Xem đầy đủ ${values.length} đơn vị`}
              aria-describedby={anchor ? tooltipId : undefined}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') show();
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === 'mouse' && document.activeElement !== trigger.current) setAnchor(null);
              }}
              onFocus={show}
              onBlur={() => setAnchor(null)}
              onClick={(event) => {
                event.stopPropagation();
                show();
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && anchor) {
                  event.stopPropagation();
                  setAnchor(null);
                }
              }}
              className="ml-1 inline-flex cursor-pointer rounded-full bg-[#E2E8F0]/70 px-1.5 align-middle text-[10px] leading-4 font-semibold text-[#475569] hover:bg-[#E2E8F0] focus-visible:outline-2 focus-visible:outline-[#357ABC]"
            >
              +{extra}
            </button>
          )}
        </span>
      ))}
      {anchor && extra > 0 && createPortal(
        <div
          id={tooltipId}
          role="tooltip"
          className="pointer-events-none fixed z-[60] w-36 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-left text-xs font-medium text-[#334155] shadow-lg"
          style={{
            left: Math.max(8, Math.min(anchor.left, window.innerWidth - 152)),
            ...(anchor.top > window.innerHeight / 2
              ? { bottom: window.innerHeight - anchor.top + 6 }
              : { top: anchor.bottom + 6 }),
          }}
        >
          {values.map((value) => <div key={value}>{value}</div>)}
        </div>,
        document.body
      )}
    </>
  );
}
