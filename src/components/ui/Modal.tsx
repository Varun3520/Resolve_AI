import React from 'react';
import { cn } from '../../lib/utils';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  maxWidth?: string;
}

export function Modal({ isOpen, onClose, title, children, footer, className, maxWidth = "max-w-lg" }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overflow-x-hidden bg-on-surface/50 p-4">
      <div 
        className={cn(
          "relative w-full rounded-xl bg-surface-container-lowest p-6 custom-shadow animate-in fade-in zoom-in-95",
          maxWidth,
          className
        )}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-headline-md text-headline-md text-primary">{title}</h3>
          <button 
            onClick={onClose}
            className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="font-body-md text-on-surface">
          {children}
        </div>
        {footer && (
          <div className="mt-6 flex items-center justify-end gap-3 border-t border-outline-variant pt-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
