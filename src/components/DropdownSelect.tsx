import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import type { SearchableOption } from './SearchableSelect';

interface DropdownSelectProps {
  value: string;
  options: SearchableOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  disabled?: boolean;
  compact?: boolean;
}

export function DropdownSelect({ value, options, onChange, ariaLabel, disabled, compact }: DropdownSelectProps) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const selectedIndex = options.findIndex((option) => option.value === value);
  const [activeIndex, setActiveIndex] = useState(0);
  const open = (index = Math.max(0, selectedIndex)) => {
    trigger.current?.focus({ preventScroll: true });
    setActiveIndex(index);
    setAnchor(trigger.current?.getBoundingClientRect() ?? null);
  };

  useEffect(() => {
    if (!anchor) return;
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!trigger.current?.contains(target) && !list.current?.contains(target)) setAnchor(null);
    };
    const closeOnMove = (event: Event) => {
      if (event.target instanceof Node && list.current?.contains(event.target)) return;
      setAnchor(null);
    };
    document.addEventListener('pointerdown', closeOutside);
    window.addEventListener('resize', closeOnMove);
    window.addEventListener('scroll', closeOnMove, true);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      window.removeEventListener('resize', closeOnMove);
      window.removeEventListener('scroll', closeOnMove, true);
    };
  }, [anchor]);

  useEffect(() => {
    const menu = list.current;
    const option = document.getElementById(`${id}-${activeIndex}`);
    if (!anchor || !menu || !option) return;
    const bounds = menu.getBoundingClientRect();
    const row = option.getBoundingClientRect();
    if (row.top < bounds.top) menu.scrollTop += row.top - bounds.top;
    else if (row.bottom > bounds.bottom) menu.scrollTop += row.bottom - bounds.bottom;
  }, [anchor, activeIndex, id]);

  const choose = (nextValue: string) => {
    onChange(nextValue);
    setAnchor(null);
  };

  const availableBelow = anchor ? window.innerHeight - anchor.bottom : 0;
  const above = !!anchor && availableBelow < Math.min(240, options.length * 36 + 8) && anchor.top > availableBelow;

  return (
    <>
      <button
        ref={trigger}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={!!anchor}
        aria-controls={anchor ? id : undefined}
        aria-activedescendant={anchor ? `${id}-${activeIndex}` : undefined}
        disabled={disabled}
        onClick={() => anchor ? setAnchor(null) : open()}
        onBlur={() => setAnchor(null)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && anchor) {
            event.preventDefault();
            event.stopPropagation();
            setAnchor(null);
          } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            if (anchor) setActiveIndex((index) => (index + step + options.length) % options.length);
            else open(selectedIndex < 0 && step < 0 ? options.length - 1 : Math.max(0, selectedIndex));
          } else if (anchor && (event.key === 'Home' || event.key === 'End')) {
            event.preventDefault();
            setActiveIndex(event.key === 'Home' ? 0 : options.length - 1);
          } else if (anchor && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            const option = options[activeIndex];
            if (option) choose(option.value);
          }
        }}
        className={`flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] text-left text-[#0F172A] dark:text-[#F1F5F9] focus-visible:border-[#2563EB] dark:focus-visible:border-[#60A5FA] focus-visible:outline-2 focus-visible:outline-[#2563EB]/30 disabled:cursor-default disabled:bg-[#F8FAFC] dark:disabled:bg-[#0F172A] ${compact ? 'erp-numeric h-7 min-w-[64px] rounded-md px-2.5 text-[12px]' : 'h-9 rounded-lg px-3 text-[13px]'}`}
      >
        <span className="truncate">{options[selectedIndex]?.label ?? options[0]?.label}</span>
        {!disabled && <ChevronDown className="size-4 shrink-0 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />}
      </button>
      {anchor && createPortal(
        <div
          id={id}
          ref={list}
          role="listbox"
          aria-label={ariaLabel}
          style={{
            left: anchor.left,
            width: anchor.width,
            maxHeight: Math.min(240, (above ? anchor.top : availableBelow) - 8),
            ...(above ? { bottom: window.innerHeight - anchor.top + 4 } : { top: anchor.bottom + 4 }),
          }}
          className="fixed z-[80] overflow-y-auto overscroll-contain rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] p-1 shadow-lg"
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => event.stopPropagation()}
        >
          {options.map((option, index) => (
            <div
              key={option.value}
              id={`${id}-${index}`}
              role="option"
              aria-selected={value === option.value}
              onMouseMove={() => setActiveIndex(index)}
              onClick={() => choose(option.value)}
              className={`flex min-h-9 cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1 text-[13px] text-[#0F172A] dark:text-[#F1F5F9] ${index === activeIndex ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/35' : ''}`}
            >
              <span className="min-w-0 break-words">{option.label}</span>
              {value === option.value && <Check className="size-4 shrink-0 text-[#1B458E] dark:text-[#93C5FD]" aria-hidden="true" />}
            </div>
          ))}
        </div>,
        document.body
      )}
    </>
  );
}

export const pageSizeOptions = [10, 20, 50, 100].map((size) => ({ value: String(size), label: String(size) }));
