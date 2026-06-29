import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

const sizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  icon,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-aday-ink/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal
        aria-labelledby="modal-title"
        className={cn(
          'relative w-full bg-white rounded-2xl shadow-sticker border border-aday-ink/10',
          'max-h-[90vh] flex flex-col',
          sizeClasses[size]
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-aday-ink/8">
          <div className="flex items-start gap-3 min-w-0">
            {icon && (
              <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-aday-blue/10 text-aday-blue flex items-center justify-center">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h2 id="modal-title" className="font-display text-lg font-bold text-aday-ink truncate">
                {title}
              </h2>
              {description && (
                <p className="text-sm text-gray-500 mt-0.5">{description}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex-shrink-0 p-2 rounded-lg text-gray-400 hover:text-aday-ink hover:bg-aday-cream transition-colors"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>

        {footer && (
          <div className="px-6 py-4 border-t border-aday-ink/8 bg-aday-cream/50 rounded-b-2xl flex gap-3 justify-end">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export const inputClassName =
  'w-full px-3 py-2.5 rounded-xl border border-aday-ink/15 bg-white text-aday-ink placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-aday-blue/30 focus:border-aday-blue/40 transition-shadow';

export const labelClassName = 'block text-sm font-medium text-aday-ink mb-1.5';

export default Modal;
