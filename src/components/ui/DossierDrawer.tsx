import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface DossierDrawerProps {
  open: boolean;
  title: string;
  subtitle?: string;
  eyebrow?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function DossierDrawer({
  open,
  title,
  subtitle,
  eyebrow,
  onClose,
  children,
  footer,
}: DossierDrawerProps) {
  const [rendered, setRendered] = useState(open);
  const [visible, setVisible] = useState(false);

  // Cache content while closing so the panel never flashes empty white
  const cacheRef = useRef({ title, subtitle, eyebrow, children, footer });
  if (open) {
    cacheRef.current = { title, subtitle, eyebrow, children, footer };
  }

  useEffect(() => {
    if (open) {
      setRendered(true);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
      return () => cancelAnimationFrame(raf);
    }
    setVisible(false);
    const timer = window.setTimeout(() => setRendered(false), 220);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!rendered) return null;

  const content = cacheRef.current;

  // Portal directly into document.body so no ancestor transform/overflow traps it
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={content.title}
    >
      <div
        data-open={visible ? 'true' : 'false'}
        className="drawer-backdrop fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        data-open={visible ? 'true' : 'false'}
        className="drawer-sheet relative z-10 flex h-full w-full max-w-lg flex-col border-l border-[#e2e8f0] bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-[#e2e8f0] px-6 py-5">
          <div className="min-w-0">
            {content.eyebrow ? (
              <div className="text-xs font-semibold text-[#1d4ed8]">
                {content.eyebrow}
              </div>
            ) : null}
            <h2 className="font-display mt-1 truncate text-2xl font-bold text-[#0f172a]">
              {content.title}
            </h2>
            {content.subtitle ? (
              <p className="mt-1 text-sm leading-relaxed text-[#475569]">
                {content.subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm shrink-0 !h-8 !w-8 !rounded-full !p-0"
            aria-label="Close details panel"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {content.children}
        </div>

        {content.footer ? (
          <footer className="border-t border-[#e2e8f0] bg-[#f8f9fb] px-6 py-4">
            {content.footer}
          </footer>
        ) : null}
      </aside>
    </div>,
    document.body
  );
}

export function DrawerField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="text-xs font-medium text-[#64748b]">{label}</div>
      <div className="mt-1 text-sm font-medium text-[#0f172a]">{children}</div>
    </div>
  );
}
