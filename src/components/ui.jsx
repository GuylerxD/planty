import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const BTN_VARIANTS = {
  primary: 'bg-primary text-white hover:bg-primary-hover active:bg-primary-hover',
  secondary: 'bg-surface-muted text-ink hover:bg-border/70 border border-border',
  outline: 'bg-surface text-ink border border-border hover:bg-surface-muted',
  accent: 'bg-accent text-white hover:bg-accent-hover',
  danger: 'bg-danger text-white hover:bg-danger-hover',
  dangerSoft: 'bg-danger-soft text-danger-ink hover:bg-danger/15 border border-danger/25',
  ghost: 'bg-transparent text-ink-muted hover:bg-surface-muted hover:text-ink',
};

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const sizes = {
    md: 'min-h-11 px-4 py-2 text-sm',
    sm: 'min-h-11 px-3 py-1.5 text-sm',
    icon: 'min-h-11 min-w-11 p-2',
  };
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${BTN_VARIANTS[variant] ?? BTN_VARIANTS.primary} ${sizes[size] ?? sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({ padded = true, className = '', children, ...props }) {
  return (
    <div
      className={`bg-surface rounded-2xl border border-border shadow-2xs ${padded ? 'p-4' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

const BADGE_TONES = {
  neutral: 'bg-surface-muted text-ink-muted border-border',
  primary: 'bg-primary-soft text-primary-ink border-primary/20',
  safe: 'bg-safe-soft text-safe-ink border-safe/20',
  warn: 'bg-warn-soft text-warn-ink border-warn/25',
  danger: 'bg-danger-soft text-danger-ink border-danger/25',
  accent: 'bg-accent-soft text-accent-ink border-accent/25',
};

export function Badge({ tone = 'neutral', className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-tight ${BADGE_TONES[tone] ?? BADGE_TONES.neutral} ${className}`}
    >
      {children}
    </span>
  );
}

export function Field({ label, htmlFor, hint, error, className = '', children }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-sm text-ink-muted">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputClass =
  'w-full min-h-11 rounded-xl border border-border bg-surface px-3 py-2 text-base text-ink placeholder:text-ink-muted/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary';

export function Segmented({ options, value, onChange, ariaLabel, className = '' }) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`grid rounded-2xl bg-surface-muted p-1 border border-border gap-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`min-h-11 rounded-xl px-2.5 py-1.5 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary ${
              active
                ? 'bg-surface text-primary-ink shadow-2xs border border-border/80'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function Sheet({ open, onClose, title, subtitle, footer, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const toastCtx = useContext(ToastContext);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  if (!open) return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={(e) => {
        if (e.target !== e.currentTarget) return;
        onClose();
      }}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-0 mt-auto w-full max-w-none rounded-t-3xl bg-bg p-0 shadow-xl border-t border-border sm:m-auto sm:max-w-lg sm:rounded-2xl sm:border max-h-[92dvh] sm:max-h-[86dvh] open:flex flex-col overflow-hidden"
    >
      <div className="flex items-start justify-between gap-3 bg-surface px-4 py-3.5 border-b border-border shrink-0">
        <div className="min-w-0">
          <h2 id={titleId} className="text-lg font-bold text-ink truncate">
            {title}
          </h2>
          {subtitle && <p className="text-sm text-ink-muted truncate">{subtitle}</p>}
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="סגירה" className="shrink-0">
          <X className="w-5 h-5" />
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">{children}</div>
      {toastCtx?.toast && (
        <div role="status" aria-live="polite" className="shrink-0 px-4 py-2 bg-bg border-t border-border">
          <ToastBar toast={toastCtx.toast} onDismiss={toastCtx.dismiss} />
        </div>
      )}
      {footer && (
        <div className="bg-surface px-4 py-3 border-t border-border shrink-0 pb-safe">{footer}</div>
      )}
    </dialog>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'אישור',
  cancelLabel = 'ביטול',
  danger = false,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  if (!open) return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onClose={(e) => {
        if (e.target !== e.currentTarget) return;
        onClose();
      }}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-surface p-5 shadow-xl border border-border max-h-[85dvh] overflow-y-auto"
    >
      <h2 id={titleId} className="text-lg font-bold text-ink">
        {title}
      </h2>
      <p id={descId} className="mt-2 text-sm text-ink-muted whitespace-pre-line">
        {message}
      </p>
      <div className="mt-5 flex items-center justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          {cancelLabel}
        </Button>
        <Button
          variant={danger ? 'danger' : 'primary'}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </dialog>,
    document.body,
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <Card padded={false} className="text-center py-8 px-5 flex flex-col items-center gap-3">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-primary-soft text-primary-ink flex items-center justify-center">
          <Icon className="w-6 h-6" aria-hidden="true" />
        </div>
      )}
      <div className="space-y-1 max-w-xs">
        <h3 className="text-base font-bold text-ink">{title}</h3>
        {description && <p className="text-sm text-ink-muted">{description}</p>}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </Card>
  );
}

const ToastContext = createContext(null);

function ToastBar({ toast, onDismiss }) {
  return (
    <div className="pointer-events-auto flex items-center justify-between gap-3 rounded-2xl bg-ink text-white px-4 py-2.5 shadow-lg">
      <span className="text-sm font-medium">{toast.message}</span>
      <div className="flex items-center gap-1 shrink-0">
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={() => {
              toast.onAction();
              onDismiss();
            }}
            className="min-h-11 px-3 rounded-xl text-sm font-bold text-warn-soft hover:bg-white/10 cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
          >
            {toast.actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="סגירת הודעה"
          className="min-h-11 min-w-11 flex items-center justify-center rounded-xl text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const dismiss = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast(null);
  }, []);

  const showToast = useCallback((message, options = {}) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const id = Date.now();
    setToast({
      id,
      message,
      actionLabel: options.actionLabel ?? null,
      onAction: options.onAction ?? null,
    });
    const duration = options.duration ?? (options.onAction ? 6000 : 3500);
    timerRef.current = setTimeout(() => {
      setToast((cur) => (cur?.id === id ? null : cur));
    }, duration);
  }, []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return (
    <ToastContext.Provider value={{ toast, showToast, dismiss }}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 z-40 mx-auto max-w-md pointer-events-none"
          style={{ bottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <ToastBar toast={toast} onDismiss={dismiss} />
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
