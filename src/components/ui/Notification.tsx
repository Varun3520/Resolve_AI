import React from 'react';
import { cn } from '../../lib/utils';

export interface NotificationProps {
  title: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  onClose?: () => void;
  className?: string;
}

export function Notification({ title, message, type = 'info', onClose, className }: NotificationProps) {
  return (
    <div 
      className={cn(
        "flex w-full max-w-sm overflow-hidden rounded-lg custom-shadow bg-surface-container-lowest border border-outline-variant animate-in slide-in-from-right-8",
        className
      )}
    >
      <div 
        className={cn("flex w-12 items-center justify-center", {
          'bg-secondary text-on-secondary': type === 'info',
          'bg-[#2D3A24] text-white': type === 'success',
          'bg-secondary-fixed text-on-secondary-fixed': type === 'warning',
          'bg-error text-on-error': type === 'error',
        })}
      >
        <span className="material-symbols-outlined">
          {type === 'info' && 'info'}
          {type === 'success' && 'check_circle'}
          {type === 'warning' && 'warning'}
          {type === 'error' && 'error'}
        </span>
      </div>
      <div className="px-4 py-3">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-title-lg text-[14px] text-primary">{title}</h3>
            <p className="font-body-md text-sm text-on-surface-variant mt-1">{message}</p>
          </div>
          {onClose && (
            <button 
              onClick={onClose}
              className="ml-4 text-on-surface-variant hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
