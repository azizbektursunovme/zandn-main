'use client';

import { useEffect, useRef } from 'react';
import { Icon } from './Icon';

/** Native modal dialog: focus trap, Esc and inert background come from the browser. */
export function Dialog({ open, onClose, className, label, closeLabel, children }: {
  open: boolean; onClose: () => void; className: string; label: string; closeLabel: string; children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Text selected inside and released outside is not a click on the backdrop.
  const down = useRef<EventTarget | null>(null);
  useEffect(() => {
    const el = ref.current!;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog ref={ref} className={`dialog ${className}`} aria-label={label}
      onClose={onClose} onPointerDown={(e) => { down.current = e.target; }} onClick={(e) => { if (e.target === e.currentTarget && down.current === e.currentTarget) onClose(); }}>
      <div className="dialog__in">
        <button type="button" className="icon-btn dialog__close" onClick={onClose} aria-label={closeLabel}><Icon name="close" /></button>
        {children}
      </div>
    </dialog>
  );
}
