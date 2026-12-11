import React, { useEffect, useId, useRef } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  closeLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}

/** Dialogo de confirmacao com <dialog> nativo: foco preso, Esc fecha e foco volta ao gatilho. */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  body,
  confirmLabel,
  closeLabel,
  onConfirm,
  onClose
}) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const bodyId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      className="w-full max-w-md rounded-lg border border-spectrum-border bg-spectrum-surface p-0 text-spectrum-text-primary backdrop:bg-black/60"
    >
      <div className="space-y-4 p-5">
        <h2 id={titleId} className="text-balance text-base font-semibold">
          {title}
        </h2>
        <p id={bodyId} className="text-pretty text-sm text-spectrum-text-secondary">
          {body}
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="rounded-md border border-spectrum-border bg-spectrum-canvas px-4 py-2 text-sm font-medium hover:border-spectrum-accent"
          >
            {closeLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-md bg-spectrum-accent px-4 py-2 text-sm font-medium text-white hover:bg-spectrum-accent-hover"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
};
