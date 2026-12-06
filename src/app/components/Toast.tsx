import React, { useEffect } from 'react';
import { X, Check, AlertCircle, Info } from 'lucide-react';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  duration?: number;
  onClose: () => void;
}

const ICONS = {
  success: <Check className="w-4 h-4 text-ok" strokeWidth={2.5} />,
  error: <AlertCircle className="w-4 h-4 text-mark" />,
  info: <Info className="w-4 h-4 text-graphite" />,
};

export const Toast: React.FC<ToastProps> = ({ message, type = 'success', duration, onClose }) => {
  // Errors stay a little longer so they can be read
  const timeout = duration ?? (type === 'error' ? 6000 : 3000);

  useEffect(() => {
    const timer = setTimeout(onClose, timeout);
    return () => clearTimeout(timer);
  }, [timeout, onClose]);

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 min-w-[280px] max-w-md pl-3.5 pr-2 py-2.5 rounded-md border bg-raised text-ink text-sm shadow-[0_10px_30px_-14px_rgb(var(--scrim)/0.45)] ${
        type === 'error' ? 'border-mark/50' : 'border-rule-strong'
      }`}
    >
      <span className="mt-0.5 shrink-0">{ICONS[type]}</span>
      <span className="flex-1 leading-snug pt-px">{message}</span>
      <button type="button" onClick={onClose} className="icon-btn -my-1 shrink-0" aria-label="Dismiss">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
