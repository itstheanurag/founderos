import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface DropdownOption {
  value: string;
  label: string;
}

interface DropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  ariaLabel: string;
  className?: string;
}

export function Dropdown({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex h-[38px] max-w-[210px] cursor-pointer items-center justify-between gap-2 rounded-[9px] border px-3 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] ${
          open
            ? 'border-[#1d4ed8] bg-white text-[#0f172a] shadow-[0_0_0_3px_rgba(29,78,216,0.12)]'
            : 'border-transparent bg-[#f0f2f5] text-[#0f172a] hover:bg-[#e6e9ef]'
        }`}
      >
        <span className="truncate">{selected?.label ?? value}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#475569] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#1d4ed8]' : ''
          }`}
        />
      </button>

      {open ? (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className="dropdown-panel absolute left-0 z-40 mt-1.5 max-h-64 min-w-[180px] overflow-y-auto rounded-[11px] border border-[#e2e8f0] bg-white p-1 shadow-[0_10px_28px_-6px_rgba(15,23,42,0.16),0_2px_6px_rgba(15,23,42,0.06)]"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[7px] px-2.5 py-2 text-left text-[13px] transition-colors duration-100 ${
                    active
                      ? 'bg-[#eff6ff] font-semibold text-[#1d4ed8]'
                      : 'text-[#334155] hover:bg-[#f4f5f7] hover:text-[#0f172a]'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {active ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#1d4ed8]" />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
