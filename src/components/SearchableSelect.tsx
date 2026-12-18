import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, X } from 'lucide-react';

export interface SearchableOption {
  value: string;
  label: string;
  subLabel?: string;
}

interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SearchableOption[];
  placeholder?: string;
  ariaLabel?: string;
  clearable?: boolean;
  searchPlaceholder?: string;
  disabled?: boolean;
}

function normalizeSearchText(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Tất cả',
  ariaLabel,
  clearable = true,
  searchPlaceholder,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 0,
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!dropdownRef.current || !dropdownRef.current.contains(target))
      ) {
        setIsOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const updatePosition = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      setCoords({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
      });
    };
    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen]);

  const filteredOptions = useMemo(() => {
    const q = normalizeSearchText(query.trim());
    if (!q) return options;
    return options.filter(
      (opt) =>
        normalizeSearchText(opt.label).includes(q) ||
        (opt.subLabel && normalizeSearchText(opt.subLabel).includes(q))
    );
  }, [options, query]);

  const displayValue = isOpen ? query : selectedOption?.label ?? '';

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setQuery('');
    setIsOpen(false);
  };

  return (
    <div
      ref={containerRef}
      className="relative"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !isOpen) return;
        event.stopPropagation();
        setIsOpen(false);
        setQuery('');
      }}
    >
      <input
        type="text"
        disabled={disabled}
        value={displayValue}
        onKeyDown={(event) => {
          if (!isOpen || event.key !== 'Enter') return;
          event.preventDefault();
          if (filteredOptions.length === 1) handleSelect(filteredOptions[0].value);
        }}
        onClick={() => {
          if (!disabled) setIsOpen(true);
        }}
        onFocus={() => {
          if (disabled) return;
          setQuery('');
          setIsOpen(true);
        }}
        onChange={(e) => {
          if (disabled) return;
          setQuery(e.target.value);
          if (!isOpen) setIsOpen(true);
        }}
        placeholder={isOpen && searchPlaceholder ? searchPlaceholder : selectedOption?.label ?? placeholder}
        aria-label={ariaLabel}
        className={`h-9 w-full rounded-lg border border-[#E2E8F0] bg-white pl-3 pr-8 text-[13px] text-[#0F172A] transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:cursor-default disabled:bg-[#F8FAFC] disabled:text-[#334155] ${
          selectedOption && !isOpen
            ? 'placeholder:text-[#0F172A]'
            : 'placeholder:text-[#0F172A]/80'
        }`}
      />

      {value && clearable && !disabled ? (
        <button
          type="button"
          onClick={() => handleSelect('')}
          className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#475569]"
          title="Xóa lựa chọn"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : (
        <ChevronDown
          className={`pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      )}

      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
            }}
            className="z-[9999] max-h-60 overflow-y-auto overscroll-contain rounded-lg border border-[#E2E8F0] bg-white py-1 shadow-lg"
          >
            {clearable && (
              <button
                type="button"
                onClick={() => handleSelect('')}
                className={`flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-[13px] transition-colors hover:bg-[#F8FAFC] ${
                  value === '' ? 'bg-[#EFF6FF]/60 font-medium text-[#1D4ED8]' : 'text-[#475569]'
                }`}
              >
                <span>{placeholder}</span>
                {value === '' && <Check className="h-3.5 w-3.5 text-[#2563EB]" />}
              </button>
            )}

            {filteredOptions.length === 0 ? (
              <div className="px-3 py-2.5 text-center text-[12px] text-[#94A3B8]">
                Không tìm thấy kết quả phù hợp
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelect(opt.value)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-[13px] transition-colors hover:bg-[#F8FAFC] ${
                      isSelected
                        ? 'bg-[#EFF6FF]/70 font-medium text-[#1D4ED8]'
                        : 'text-[#0F172A]'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                    )}
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </div>
  );
};

