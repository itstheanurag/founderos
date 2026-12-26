import { memo, useLayoutEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { TrackerTab } from '../../types/radar';

export interface SegmentedTabItem {
  id: TrackerTab;
  label: string;
  icon: LucideIcon;
  count?: number;
}

interface SegmentedTabsProps {
  items: SegmentedTabItem[];
  activeId: TrackerTab | null;
  onChange: (id: TrackerTab) => void;
}

export const SegmentedTabs = memo(function SegmentedTabs({
  items,
  activeId,
  onChange,
}: SegmentedTabsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  useLayoutEffect(() => {
    const update = () => {
      if (!activeId) {
        setIndicator((prev) => ({ ...prev, ready: false }));
        return;
      }
      const container = containerRef.current;
      const activeEl = tabRefs.current[activeId];
      if (!container || !activeEl) return;
      const cRect = container.getBoundingClientRect();
      const tRect = activeEl.getBoundingClientRect();
      setIndicator({
        left: tRect.left - cRect.left + container.scrollLeft,
        width: tRect.width,
        ready: true,
      });
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [activeId]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label="FounderOS trackers"
      className="no-scrollbar relative flex h-full items-stretch gap-0.5 overflow-x-auto sm:gap-1"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-t-full bg-[#1d4ed8]"
        style={{
          width: `${indicator.width}px`,
          transform: `translateX(${indicator.left}px)`,
          opacity: indicator.ready ? 1 : 0,
          transition: indicator.ready
            ? 'transform 220ms var(--ease-out), width 220ms var(--ease-out), opacity 120ms ease'
            : 'none',
        }}
      />

      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(node) => {
              tabRefs.current[item.id] = node;
            }}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className="group relative flex h-full shrink-0 cursor-pointer items-center whitespace-nowrap px-0.5 focus-visible:outline-none"
          >
            <span
              className={`rounded-lg px-2.5 py-1.5 text-[13px] transition-colors duration-150 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[#1d4ed8] ${
                active
                  ? 'font-semibold text-[#0f172a]'
                  : 'font-medium text-[#64748b] group-hover:bg-[#f4f5f7] group-hover:text-[#0f172a]'
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
});
